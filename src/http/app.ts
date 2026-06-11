import Koa from "koa";
import { bodyParser } from "@koa/bodyparser";

import { errorHandler } from "@/http/middleware";
import {
  adminRoute,
  authRoute,
  eventsRoute,
  feedRoute,
  healthRoute,
  jobsRoute,
} from "@/http/routes";

export function createApp(): Koa {
  const app = new Koa();

  // Middleware
  app.use(errorHandler);
  app.use(bodyParser());

  // Routes
  app.use(healthRoute);
  app.use(authRoute);
  app.use(adminRoute);
  app.use(eventsRoute);
  app.use(feedRoute);
  app.use(jobsRoute);

  return app;
}
