import Router from "@koa/router";
import compose from "koa-compose";
import multer from "@koa/multer";
import { z } from "zod";
import { requireRole } from "@/http/middleware/auth";
import { createNotificationSchema, csvUploadFormSchema } from "@/http/dto";
import { parseAccountIdsCsv } from "@/http/csv";
import { createDefinition } from "@/repos/definitionRepo";
import { createCsvNotification } from "@/services/csvUpload";
import {
  removeNotification,
  setNotificationActive,
} from "@/services/notificationAdmin";

const router = new Router({ prefix: "/admin" });
router.use(requireRole("admin"));

const idParam = z.coerce.number().int().positive();
const patchSchema = z.object({ active: z.boolean() });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024 }, // 1 MiB of account ids is plenty for this scope
});

// Create an event or filter notification. Created as a draft; armed via PATCH.
router.post("/notifications", async (ctx) => {
  const dto = createNotificationSchema.parse(ctx.request.body);
  if (dto.type === "csv") {
    ctx.status = 400;
    ctx.body = {
      error: "csv notifications are created via POST /admin/notifications/csv",
    };
    return;
  }
  const id = await createDefinition(dto);
  ctx.status = 201;
  ctx.body = { id };
});

// Create a csv notification: multipart form fields + a "file" field with one
// account id per line. Committed at upload — there is no draft state for csv.
router.post("/notifications/csv", upload.single("file"), async (ctx) => {
  if (!ctx.file) {
    ctx.status = 400;
    ctx.body = { error: 'missing csv upload (multipart field name: "file")' };
    return;
  }
  const form = csvUploadFormSchema.parse(ctx.request.body);
  const accountIds = parseAccountIdsCsv(ctx.file.buffer);
  ctx.status = 201;
  ctx.body = await createCsvNotification({ ...form, accountIds });
});

// Arm or disarm (csv is refused with a 422 — one-time send, not editable).
router.patch("/notifications/:id", async (ctx) => {
  const id = idParam.parse(ctx.params.id);
  const { active } = patchSchema.parse(ctx.request.body);
  await setNotificationActive(id, active);
  ctx.body = { id, active };
});

// Remove from app: hides it from everyone, including accounts that saw it.
router.post("/notifications/:id/remove", async (ctx) => {
  const id = idParam.parse(ctx.params.id);
  await removeNotification(id);
  ctx.body = { id, removed: true };
});

export const adminRoute = compose([router.routes(), router.allowedMethods()]);
