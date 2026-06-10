import Router from "@koa/router";
import compose from "koa-compose";
import { createNotificationSchema } from "@/http/dto";
import { createDefinition } from "@/repos/definitionRepo";

const router = new Router({ prefix: "/admin" });

router.post("/notifications", async (ctx) => {
  const dto = createNotificationSchema.parse(ctx.request.body);
  const id = await createDefinition(dto);
  ctx.status = 201;
  ctx.body = { id };
});

export const adminRoute = compose([router.routes(), router.allowedMethods()]);
