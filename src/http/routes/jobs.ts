import Router from "@koa/router";
import compose from "koa-compose";
import { runFilterEval } from "@/services/filterEval";

const router = new Router({ prefix: "/admin/jobs" });

// Trigger endpoint for what runs on a schedule (cron) in production.
// Exposed over HTTP so the job is runnable and observable during review.
router.post("/run-filter-eval", async (ctx) => {
  ctx.body = await runFilterEval(new Date());
});

export const jobsRoute = compose([router.routes(), router.allowedMethods()]);
