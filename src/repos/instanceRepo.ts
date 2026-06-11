import { sql } from "kysely";
import { db } from "@/db/connection";
import { visibilityWindowStart } from "@/domain/visibility";

// MySQL DATETIME rounds fractional seconds to the NEAREST second, so a
// timestamp like .7s rounds UP — briefly future-dating a "send now" row and
// hiding it from an immediate feed read. Floor to whole seconds on write.
function floorToSecond(d: Date): Date {
  return new Date(Math.floor(d.getTime() / 1000) * 1000);
}

export interface NewInstance {
  definitionId: number;
  accountId: number;
  wentLiveAt: Date;
  dedupKey: string | null;
}

// INSERT IGNORE: rows that collide with UNIQUE(definition_id, account_id, dedup_key)
// are skipped instead of erroring — the constraint is the dedup logic, so
// re-running a send pass can never double-send. Returns how many actually inserted.
export async function insertIgnoringDuplicates(
  rows: NewInstance[],
): Promise<number> {
  if (rows.length === 0) return 0;
  const result = await db
    .insertInto("notification_instances")
    .ignore()
    .values(
      rows.map((r) => ({
        definition_id: r.definitionId,
        account_id: r.accountId,
        went_live_at: floorToSecond(r.wentLiveAt),
        dedup_key: r.dedupKey,
        clicked: false,
        clicked_at: null,
      })),
    )
    .executeTakeFirst();
  return Number(result.numInsertedOrUpdatedRows ?? 0);
}

export interface FeedItem {
  instanceId: number;
  headline: string;
  subheadline: string | null;
  iconUrl: string | null;
  link: string | null;
  wentLiveAt: Date;
  clicked: boolean;
}

// Note: We don't filter on `active` here because deactivating stops new sends, but already-sent notifications
// must stay visible per the spec.

// Returns the notifications an account can currently see, newest first.
export async function feedForAccount(
  accountId: number,
  now: Date,
): Promise<FeedItem[]> {
  const rows = await db
    .selectFrom("notification_instances as i")
    .innerJoin("notification_definitions as d", "d.id", "i.definition_id")
    .select([
      "i.id as instanceId",
      "d.headline",
      "d.subheadline",
      "d.icon_url as iconUrl",
      "d.link",
      "i.went_live_at as wentLiveAt",
      "i.clicked",
    ])
    .where("i.account_id", "=", accountId)
    .where("i.went_live_at", "<=", now) // future-dated rows don't show until their time passes
    .where("i.went_live_at", ">=", visibilityWindowStart(now)) // 2-month visibility window
    .where("d.removed", "=", 0) // removed notifications disappear for everyone
    .orderBy("i.went_live_at", "desc")
    .execute();

  return rows.map((r) => ({
    instanceId: r.instanceId,
    headline: r.headline,
    subheadline: r.subheadline,
    iconUrl: r.iconUrl,
    link: r.link,
    wentLiveAt: r.wentLiveAt,
    clicked: r.clicked !== 0, // MySQL returns BOOLEAN columns as 0/1
  }));
}

// Marks a notification clicked, but only if it belongs to this account.
// Returns whether a row matched so the route can 404 on someone else's id.
// COALESCE keeps the first click time if they click again.
export async function markClicked(
  instanceId: number,
  accountId: number,
): Promise<boolean> {
  const result = await db
    .updateTable("notification_instances")
    .set({ clicked: true, clicked_at: sql`COALESCE(clicked_at, NOW())` })
    .where("id", "=", instanceId)
    .where("account_id", "=", accountId)
    .executeTakeFirst();
  return Number(result.numUpdatedRows) > 0;
}

// The cleanup job's delete: removes instances older than the visibility
// window. The feed already refuses to show these; this is the actual wipe.
export async function deleteExpired(before: Date): Promise<number> {
  const result = await db
    .deleteFrom("notification_instances")
    .where("went_live_at", "<", before)
    .executeTakeFirst();
  return Number(result.numDeletedRows ?? 0);
}
