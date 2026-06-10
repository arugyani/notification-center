import { z } from "zod";

const notificationContent = {
  headline: z.string().min(1),
  subheadline: z.url().max(2048).optional(),
  iconUrl: z.url().max(2048).optional(),
  link: z.url().max(2048).optional(),
};

export const createNotificationSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("filter"),
    ...notificationContent,
    filter: z.object({
      countries: z.array(z.enum(["US", "CA"])).optional(),
      policies: z.array(z.enum(["Monthly", "Annual"])).optional(),
      statuses: z.array(z.enum(["New Member", "Friend", "BFF"])).optional(),
      creditsMin: z.number().int().nonnegative().optional(),
      creditsMax: z.number().int().nonnegative().optional(),
    }),
  }),
  z.object({
    type: z.literal("event"),
    ...notificationContent,
    eventType: z.enum(["shipped", "enrolled", "preenroll_audiobook"]),
    delayDays: z.number().int().nonnegative().optional(),
  }),
]);

export type CreateNotificationDto = z.infer<typeof createNotificationSchema>;
