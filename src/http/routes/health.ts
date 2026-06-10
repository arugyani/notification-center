import Router from "@koa/router";
import compose from "koa-compose";

const router = new Router();

router.get("/health", (ctx) => {
  ctx.body = { ok: true };
});

export const healthRoute = compose([router.routes(), router.allowedMethods()]);
