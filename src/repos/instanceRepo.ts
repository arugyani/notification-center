import { db } from "@/db/connection";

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
        went_live_at: r.wentLiveAt,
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

// TODO: Add 2-month cleanup window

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
