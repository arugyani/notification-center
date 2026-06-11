import jwt from "jsonwebtoken";
import type { Middleware } from "koa";
import { config } from "@/config";

// Auth stub. Login is fake (no password check — out of scope), but the shape
// is real: identity comes from a verified token, never from the caller's
// say-so, and each router declares the role it requires.

export type Role = "admin" | "member";

export interface AuthClaims {
  accountId: number;
  role: Role;
}

export function signToken(claims: AuthClaims): string {
  return jwt.sign(claims, config.jwtSecret, { expiresIn: "8h" });
}

export function requireRole(role: Role): Middleware {
  return async (ctx, next) => {
    const header = ctx.get("authorization");
    if (!header.startsWith("Bearer ")) {
      ctx.status = 401;
      ctx.body = { error: "missing bearer token" };
      return;
    }

    let claims: AuthClaims;
    try {
      claims = jwt.verify(
        header.slice("Bearer ".length),
        config.jwtSecret,
      ) as AuthClaims;
    } catch {
      ctx.status = 401;
      ctx.body = { error: "invalid or expired token" };
      return;
    }

    if (claims.role !== role) {
      ctx.status = 403;
      ctx.body = { error: `requires ${role} role` };
      return;
    }

    ctx.state.auth = claims;
    await next();
  };
}
