import { db } from "@/db/connection";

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
