import Router from "@koa/router";
import compose from "koa-compose";
import { requireRole } from "@/http/middleware/auth";
import { ingestEventSchema } from "@/http/dto";
import { ingestEvent } from "@/services/eventIngest";

const router = new Router();
router.use(requireRole("admin"));

// Stand-in for the internal event bus. In production this would be a queue
// consumer; over HTTP it stays runnable and demoable.
router.post("/events", async (ctx) => {
  const dto = ingestEventSchema.parse(ctx.request.body);
  ctx.status = 201;
  ctx.body = await ingestEvent({
    eventType: dto.eventType,
    accountId: dto.accountId,
    occurredAt: dto.occurredAt ?? new Date(),
    audiobookPublicationDate: dto.audiobookPublicationDate ?? null,
  });
});

export const eventsRoute = compose([router.routes(), router.allowedMethods()]);
