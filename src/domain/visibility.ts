// The spec's "visible for 2 months (static months, not rolling)":
// a notification that went live in some month stays visible through the next
// month, and is wiped when the month after that begins. So at any moment, the
// oldest visible go-live time is the first day of the PREVIOUS calendar month.
//
// Used by both the feed (stop showing) and the cleanup job (actually delete),
// so the two can never disagree about where the boundary is.
export function visibilityWindowStart(now: Date): Date {
  // Date.UTC handles January: month -1 becomes December of the prior year
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
}
