# Notification Center

## Running the project

```bash
# To run the application + db
docker-compose up -d db
npm install
npm run dev

# Running the tests
./scripts/smoke.sh    # smoke tests (make sure server is running)
npm test              # unit tests
```

## Workflow

> **TL;DR:**
>
> - The most important part of this project was defining a good schema, because everything else upstream of it, like the application, is directly influenced by the decisions made there.
> - I used AI models in various ways to build this, from supporting me as a place to bounce ideas off of, to generating code and following scaffolding I laid out, to writing tests and researching libraries to support this project.
> - Testing was a driving factor for ensuring quality and actually reliable code, especially when relying on AI models for generation.

To start this project, I took a few detailed passes of the project spec. I usually do this by enabling transcription, reading everything out loud, and reasoning through my initial thoughts verbally with an AI model as the wall to bounce off of. By the end of this, I felt that above all else, this was a **data-shaped problem** and the database schema I create will influence everything upstream of it in the application layer.

This naturally lent itself to the first step in my process: building the schema. I took the initial transcription of my session going through the project spec and had an AI model generate an initial `init.sql`.

> A big point of contention here was defining the notification definitions and instances. To be frank, the project spec was initially confusing about the nature of these notifications and how they were supposed to work. An AI model was massively helpful here as I was able to use it to work my understanding of the problem through layers of abstraction (ELI5-style), until I was comfortable with the domain.

I challenged the initial `init.sql` file line by line, with some overarching themes I focused on being:

- thinking about how the three notification types should be modeled (one wide table of definitions vs. a separate table per type of notification)

- what the de-duplication mechanism should be and where it should go

- which columns deserved indexes of their own and default values

Now that I was comfortable with the project spec, the spec became much more helpful and solved a lot of problems for me, e.g. my realization that notification definitions should actually be initialized as inactive (`DEFAULT FALSE`) because the spec's own wording states that they should be "created in admin **and made active**".

After wrapping up my iteration on the schema, I verified the design by hand in the MySQL shell by testing out duplicate notification instances to test constraints, checked that events could repeat, and generally tried to break the schema in any ways I could.

---

With the schema in a reasonable place, I moved onto the application code. From here, I delegated most of the type system (conversion from schema to TypeScript) to AI and positioned myself within the pipeline along design and review. I defined the initial project structure and patterns I wanted, e.g.

- repository files being the only ones to touch the database (referencing hexagonal architecture)
- keeping thin, readable routes that are easy to read through and maintain
- abstracting error handling so that it becomes implicit across the application
- tsconfig preferences (I love absolute path imports à la `@/`)
- and tech stack preferences (e.g. kysely, vitest, etc.)

With this in place, I had the model generate the app in vertical slices that I could iteratively review, starting with a spec that references the schema and the original project spec. I would have the model generate the slice/feature and associated tests and I'd then review the implementation, call out discrepancies and iterate until it was acceptable.

> While working on this write-up, I figured that the AI agents I used would have better context on how I actually did this, so here are a few bullets paraphrased from the model on call-outs I made that were useful:
>
> - I asked whether it had tested with a _real_ CSV export rather than a hand-made file, which surfaced a bug regarding Excel exports with headerless files, resulting in a regression test.
> - The model initially installed libraries at pre-conceived notions it had about versioning to which I had it walk back and reference the live documentation for each lib to pick the latest stable versions (e.g. it selected kysely at 0.28.17, when 0.29 (latest) was stable for this project)
> - It generated a hand-rolled tsconfig that was pretty hard to read. I replaced it with `extends: @tsconfig/node22` and a couple overrides.
> - Its admin route file was generated into a jumble of code; I had it reorganized into setup → schemas → routes in lifecycle order.

One challenge with agent-generated tests is that these agents often rewrite a failing test to make it pass, so I acted as a human safeguard on what each test was allowed to claim and why.

> My broader take on AI development: These models write code faster than any human, but despite how cliché it sounds, taste and good judgement about _why_ something exists in a codebase goes a very long way.

Verification for this project happened at 3 layers:

- a unit test layer (L1)
  - 49 unit tests
- a smoke test layer (L2)
  - 17-step smoke script
- and spot-checking via manual API calls (cURL & Bruno/Postman) during development

> The smoke tests here actually helped me with catching a timing bug that the unit layer wasn't surfacing.

Finally, this write-up itself started as a massive braindump as I worked on this project that I then consolidated down. I avoid using an AI model to write in my voice but it was massively helpful at giving feedback about bits of information I wrote that wasn't relevant to this write-up, vs. what was good to discuss by referencing its own context across sessions (see my project [loaf](https://github.com/arugyani/loaf) for how that was made possible) and the project gitlog.

## Architecture & Tradeoffs

My architecture approach to this project at a high-level consisted of thought into:

- schema design
- application layer
- tech stack

### Schema

For the schema design the primary decision I ended up with was defining two types of tables for these notifications.

- `notification_definitions`
- `notification_instances`

I originally considered one-table per notification type, but notification instances need a single foreign-key target and using a wider definitions table allows the app to treat all types identically.

One trade-off here is that using a single table for the notification definitions means that columns for each type had to be nullable. This runs the risk of notifications not having it enforced that they may only be of a single type, so I moved the logic for enforcing that up to the application layer where Zod was used to handle the enforcement.

### Application Layer

The application was scaffolded to make it easy to trace requests passing through each layer in a predictable order:

- **Middleware** consists of a single error handler that handles issues on every route implicitly.
- **Routes** are thinly defined to point towards services, repos, and domains, hence the name, routes.
- **Services** handle orchestration of data across multiple queries (e.g. fan-out of events to accounts, csv upload, etc.)
- **Repos** live in isolation as the only files to touch the database.
- **Domain** holds the business logic of the application, making it easy to know where to
  reference the original project spec for validation.

A major tradeoff here is that modules are wired directly to each other instead of connecting via dependency injection. At this stage of development, it primarily meant that unit testing is dealing in full function-mocks instead of injected fake outputs.

### Tech Stack

```mermaid
flowchart TD
  C["client"] --> MW["koa middleware + jwt auth"]
  MW --> R["routes<br/>zod parses every input"]
  R --> S["services<br/>orchestration"]
  S --> REPO["repos<br/>kysely builds typed SQL"]
  R -. simple reads .-> REPO
  REPO --> DRV["mysql2<br/>pool · UTC convention"]
  DRV --> DB[("mysql 8.0<br/>aurora-compatible<br/>uq_dedup · idx_feed")]
  DOM["domain<br/>pure rules, test-first"] -.-> S
```

The choices for the tech stack that I made on top of the project spec:

- **Kysely** over an ORM like Prisma was mainly chosen since this problem seemed inherently data-shaped. Prisma is great for abstracting out the direct SQL, but Kysely presented a great opportunity to keep the SQL visible and open to discussion.
- **zod** is a great tool for managing input boundary in a TypeScript native way.
- **mysql2** because Kysely is only a query compiler it needs a driver that will handle the protocol for interacting with the database.
- **vitest** for tests
- **husky**: for pre-commit hooks

## Concerns

There's definitely a few things I'd flag here during a code review and would revisit with more time:

- Using `INSERT IGNORE` in SQL for the deduplication design works but it can lead to silently skipping over an invalid account ID when uploading a CSV. The project spec seemed to note that the accounts table was pre-existing, so it seemed like a safe assumption to go this route.

- Deactivating a notification doesn't suppress pending notification instances that were already created (e.g. delayed event or scheduled csv)

- Audiobook publication dates are set once, if it gets shifted, the notification doesn't reconcile and it will fire on the original date.

- In general, there is a lot of business logic happening in this project, and having more context on the broader domain and who/what this is serving would contribute a lot to resolving some of these concerns.

## Assumptions

1. There's a stated assumption here that the accounts table would be pre-existing, thus it seems reasonable that we could link IDs from there as foreign keys.

```
Turn on for accounts with filters (can assume these values all live on an account table)
```

2. Notifications appear every time their event gets triggered, since events are not deduplicated.

3. The project specifies Aurora MySQL but doesn't mention deployments so an assumption was made that a local implementation is fine. I built this to be compatible based on cursory research, so this project uses a matching `mysql` image. Configuration is environment-driven, so pointing at a real Aurora instance is just a connection-string change.

## Production readiness

- Notification event triggers should be linked to a pub/sub subscription rather than just exposed as an HTTP endpoint.

- There should be real scheduling via cron or EventBridge to invoke the job endpoints.

- Deployment on AWS EC2 + Aurora MySQL is necessary as well as setting up S3 buckets (or equivalent in another cloud platform) for the images.

- Real authentication with user credentials, token refresh, revocation, secret management, etc. would be a must have to release this in production.

- There's little to no observability built in to this project yet, which is a huge must for production ready code.

- Hardening to rate limit API access and request-size.

- Depending on how many users this would be propagating to as well as geographic spread of the user base, implementing DB replication may be worth considering as well.

---

If you've read this far, thank you for taking the time! Any and all feedback on this project is appreciated.
