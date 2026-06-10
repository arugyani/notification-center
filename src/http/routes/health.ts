import Router from "@koa/router";
import compose from "koa-compose";
import { pingDb } from "@/db/connection";

const router = new Router();

router.get("/health", async (ctx) => {
  await pingDb();
  ctx.body = { ok: true };
});

export const healthRoute = compose([router.routes(), router.allowedMethods()]);
