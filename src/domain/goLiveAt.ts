export type EventType = "shipped" | "enrolled" | "preenroll_audiobook";

export interface EventOccurrence {
  eventType: EventType;
  occurredAt: Date;
  delayDays?: number | null;
  audiobookPublicationDate?: Date | null;
}

const MS_PER_DAY = 86_400_000;

// When should an event-triggered notification appear?
// - normally: when the event occurred, plus the definition's delay (no delay = immediately)
// - audiobook pre-enrolls: at the audiobook's publication date, ignoring any delay
export function goLiveAt(e: EventOccurrence): Date {
  if (e.eventType === "preenroll_audiobook") {
    if (!e.audiobookPublicationDate) {
      throw new Error(
        "preenroll_audiobook events require an audiobookPublicationDate",
      );
    }
    return e.audiobookPublicationDate;
  }
  const days = e.delayDays ?? 0;
  return new Date(e.occurredAt.getTime() + days * MS_PER_DAY);
}
