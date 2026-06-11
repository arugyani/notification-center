import Router from "@koa/router";
import compose from "koa-compose";
import { z } from "zod";
import { signToken } from "@/http/middleware/auth";

const router = new Router();

const loginSchema = z.object({
  accountId: z.number().int().nonnegative(),
  role: z.enum(["admin", "member"]),
});

// Stub login: trade an account id + role for a signed token. No credential
// check — real authentication is out of scope, the token plumbing is not.
router.post("/auth/login", (ctx) => {
  const { accountId, role } = loginSchema.parse(ctx.request.body);
  ctx.body = { token: signToken({ accountId, role }) };
});

export const authRoute = compose([router.routes(), router.allowedMethods()]);
