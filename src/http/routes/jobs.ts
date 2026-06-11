import Router from "@koa/router";
import compose from "koa-compose";
import { requireRole } from "@/http/middleware/auth";
import { runFilterEval } from "@/services/filterEval";
import { visibilityWindowStart } from "@/domain/visibility";
import { deleteExpired } from "@/repos/instanceRepo";

const router = new Router({ prefix: "/admin/jobs" });
router.use(requireRole("admin"));

// Trigger endpoint for what runs on a schedule (cron) in production.
// Exposed over HTTP so the job is runnable and observable during review.
router.post("/run-filter-eval", async (ctx) => {
  ctx.body = await runFilterEval(new Date());
});

// Wipes instances past the 2-month visibility window (spec: "they are wiped
// after 2 months"). The feed stops showing them the moment the boundary
// passes; this job reclaims the rows.
router.post("/run-cleanup", async (ctx) => {
  const deleted = await deleteExpired(visibilityWindowStart(new Date()));
  ctx.body = { deleted };
});

export const jobsRoute = compose([router.routes(), router.allowedMethods()]);
