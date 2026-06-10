import type { Middleware } from "koa";
import { ZodError } from "zod";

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
    } else {
      ctx.status = 500;
      ctx.body = { error: "Internal error" };
      ctx.app.emit("error", err, ctx);
    }
  }
};
