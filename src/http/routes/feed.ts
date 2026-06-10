import Router from "@koa/router";
import compose from "koa-compose";
import { feedForAccount } from "@/repos/instanceRepo";

const router = new Router();

// TODO: replace this header with JWT id once the auth slice is made
router.get("/notifications", async (ctx) => {
  const accountId = Number(ctx.get("x-account-id"));
  if (!accountId) {
    ctx.status = 401;
    ctx.body = { error: "missing x-account-id header" };
    return;
  }
  ctx.body = { notifications: await feedForAccount(accountId, new Date()) };
});

export const feedRoute = compose([router.routes(), router.allowedMethods()]);
