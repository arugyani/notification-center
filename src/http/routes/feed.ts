import Router from "@koa/router";
import compose from "koa-compose";
import { z } from "zod";
import { requireRole, type AuthClaims } from "@/http/middleware/auth";
import { feedForAccount, markClicked } from "@/repos/instanceRepo";
import { NotFoundError } from "@/services/errors";

const router = new Router();
router.use(requireRole("member"));

// Identity comes from the verified token only. There is no way to ask for
// another account's feed.
router.get("/notifications", async (ctx) => {
  const { accountId } = ctx.state.auth as AuthClaims;
  ctx.body = { notifications: await feedForAccount(accountId, new Date()) };
});

const idParam = z.coerce.number().int().positive();

// 404 covers both "doesn't exist" and "not yours" so ids can't be probed.
router.post("/notifications/:id/click", async (ctx) => {
  const { accountId } = ctx.state.auth as AuthClaims;
  const id = idParam.parse(ctx.params.id);
  const matched = await markClicked(id, accountId);
  if (!matched) throw new NotFoundError("notification", id);
  ctx.status = 204;
});

export const feedRoute = compose([router.routes(), router.allowedMethods()]);
