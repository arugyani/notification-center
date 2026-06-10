# Notification Center

## Assumptions

There's a stated assumption here that the accounts table would be pre-existing, thus it seems reasonable that we could link IDs from there as foreign keys.

```
Turn on for accounts with filters (can assume these values all live on an account table)
```

---

- [x] Are these notification types or are they triggers for the notifications themselves?
  - There's probably some nuance here in the sense that while yes, they are triggers for notifications, the trigger for a notification should also act as its type.

```
There will be 3 types of notifications:
- Turn on for accounts with filters (can assume these values all live on an account table):
    - Country: US or CA
    - Policy: Monthly, Annual
    - Relationship status: New Member, Friend, or BFF
    - Credits: <1, >=1, =3, etc.
- Mass upload a CSV & send notification to all accountIds
- Event trigger: user takes an action that triggers a notification send
```

## Production readiness

- Given time & infra constraings, `/events` is a POST endpoint I'm going to create for event ingestion, but realistically in production this service should actually subscribe to a domain event bus + queue.
