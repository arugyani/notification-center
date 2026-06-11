import { EVENT_DEDUP_KEY } from "@/domain/dedupKey";
import { goLiveAt, type EventType } from "@/domain/goLiveAt";
import { listActiveEventDefs } from "@/repos/definitionRepo";
import { insertIgnoringDuplicates } from "@/repos/instanceRepo";

export interface EventInput {
  eventType: EventType;
  accountId: number;
  occurredAt: Date;
  audiobookPublicationDate?: Date | null;
}

// One event occurrence -> one instance per active definition listening on
// that event type. Each definition can have its own delay, so go-live time
// is computed per definition. The null dedup key means events are never
// deduped: the same event firing again creates new instances every time.
export async function ingestEvent(event: EventInput) {
  const defs = await listActiveEventDefs(event.eventType);

  const rows = defs.map((def) => ({
    definitionId: def.id,
    accountId: event.accountId,
    wentLiveAt: goLiveAt({
      eventType: event.eventType,
      occurredAt: event.occurredAt,
      delayDays: def.delayDays,
      audiobookPublicationDate: event.audiobookPublicationDate,
    }),
    dedupKey: EVENT_DEDUP_KEY,
  }));

  const notificationsCreated = await insertIgnoringDuplicates(rows);
  return { notificationsCreated };
}
