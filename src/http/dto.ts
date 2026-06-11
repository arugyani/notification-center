import { z } from "zod";

// Shared content fields: "Each notification has: icon, headline, subheadline, link"
const notificationContent = {
  headline: z.string().min(1),
  subheadline: z.string().optional(),
  iconUrl: z.url().max(2048).optional(),
  link: z.url().max(2048).optional(),
};

// One branch per notification type, in the spec's Triggers order:
// event, filter, csv. Each type's required fields are enforced here, so an
// event payload can't carry filter criteria and vice versa.
export const createNotificationSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("event"),
    ...notificationContent,
    eventType: z.enum(["shipped", "enrolled", "preenroll_audiobook"]),
    delayDays: z.number().int().nonnegative().optional(),
  }),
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
    type: z.literal("csv"),
    ...notificationContent,
    sendDate: z.coerce.date(),
  }),
]);

export type CreateNotificationDto = z.infer<typeof createNotificationSchema>;

// csv uploads arrive as a multipart form: these text fields ride alongside
// the file, which carries the account ids.
export const csvUploadFormSchema = z.object({
  ...notificationContent,
  sendDate: z.coerce.date(),
});

// Event ingestion (stands in for the internal event bus). The refine enforces
// what goLiveAt would throw on anyway: audiobook pre-enrolls need their date.
export const ingestEventSchema = z
  .object({
    eventType: z.enum(["shipped", "enrolled", "preenroll_audiobook"]),
    accountId: z.number().int().positive(),
    occurredAt: z.coerce.date().optional(),
    audiobookPublicationDate: z.coerce.date().optional(),
  })
  .refine(
    (e) =>
      e.eventType !== "preenroll_audiobook" ||
      e.audiobookPublicationDate != null,
    {
      path: ["audiobookPublicationDate"],
      message: "required for preenroll_audiobook events",
    },
  );

export type IngestEventDto = z.infer<typeof ingestEventSchema>;
