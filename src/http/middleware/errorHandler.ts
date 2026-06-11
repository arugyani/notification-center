import type { Middleware } from "koa";
import { ZodError } from "zod";
import { DomainRuleError, NotFoundError } from "@/services/errors";

export const errorHandler: Middleware = async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    if (err instanceof ZodError) {
      ctx.status = 400;
      ctx.body = {
        error: "Invalid request!",
        details: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      };
    } else if (err instanceof NotFoundError) {
      ctx.status = 404;
      ctx.body = { error: err.message };
    } else if (err instanceof DomainRuleError) {
      ctx.status = 422;
      ctx.body = { error: err.message };
    } else {
      ctx.status = 500;
      ctx.body = { error: "Internal error" };
      ctx.app.emit("error", err, ctx);
    }
  }
};
