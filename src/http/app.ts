import Koa from "koa";
import Router from "@koa/router";

export function createApp(): Koa {
  const app = new Koa();
  const router = new Router();

  router.get("/health", (ctx) => {
    ctx.body = { ok: true };
  });

  app.use(router.routes());
  return app;
}
