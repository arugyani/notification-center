import Koa from "koa";
import { bodyParser } from "@koa/bodyparser";

import { errorHandler } from "@/http/middleware";
import { adminRoute, feedRoute, healthRoute } from "@/http/routes";

export function createApp(): Koa {
  const app = new Koa();

  // Middleware
  app.use(errorHandler);
  app.use(bodyParser());

  // Routes
  app.use(healthRoute);
  app.use(adminRoute);
  app.use(feedRoute);

  return app;
}
