/**
 * This deduplication key exists to prevent the application from
 * sending the same notification instance twice (as opposed to the same definition, which
 * we can create as many instances of as we wish).
 *
 * Every row in the table of notification instances carries this key and the
 * DB will refuse to store the same one twice.
 */

export const CSV_DEDUP_KEY = "once";
export const EVENT_DEDUP_KEY = null;

// Calendar-month key in UTC, e.g. "2026-06".
export function monthKey(d: Date): string {
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}
