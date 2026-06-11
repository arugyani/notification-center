import { db } from "@/db/connection";
import type { CreateNotificationDto } from "@/http/dto";
import type { FilterCriteria } from "@/domain/filterMatch";

function toJsonCol(v: string[] | undefined): string | null {
  return v ? JSON.stringify(v) : null;
}

export interface FilterDefinition {
  id: number;
  criteria: FilterCriteria;
}

export async function createDefinition(
  dto: CreateNotificationDto,
): Promise<number> {
  const result = await db
    .insertInto("notification_definitions")
    .values({
      type: dto.type,
      headline: dto.headline,
      subheadline: dto.subheadline ?? null,
      icon_url: dto.iconUrl ?? null,
      link: dto.link ?? null,
      active: dto.type === "csv", // csv is committed at upload; filter/event start as drafts
      removed: false,
      event_type: dto.type === "event" ? dto.eventType : null,
      delay_days: dto.type === "event" ? (dto.delayDays ?? null) : null,
      filter_countries:
        dto.type === "filter" ? toJsonCol(dto.filter.countries) : null,
      filter_policies:
        dto.type === "filter" ? toJsonCol(dto.filter.policies) : null,
      filter_statuses:
        dto.type === "filter" ? toJsonCol(dto.filter.statuses) : null,
      credits_min:
        dto.type === "filter" ? (dto.filter.creditsMin ?? null) : null,
      credits_max:
        dto.type === "filter" ? (dto.filter.creditsMax ?? null) : null,
      send_date: dto.type === "csv" ? dto.sendDate : null,
    })
    .executeTakeFirstOrThrow();
  return Number(result.insertId);
}

export async function listActiveFilterDefs(): Promise<FilterDefinition[]> {
  const rows = await db
    .selectFrom("notification_definitions")
    .select([
      "id",
      "filter_countries",
      "filter_policies",
      "filter_statuses",
      "credits_min",
      "credits_max",
    ])
    .where("type", "=", "filter")
    .where("active", "=", 1)
    .where("removed", "=", 0)
    .execute();

  return rows.map((r) => ({
    id: r.id,
    criteria: {
      countries: r.filter_countries ?? undefined,
      policies: r.filter_policies ?? undefined,
      statuses: r.filter_statuses ?? undefined,
      creditsMin: r.credits_min ?? undefined,
      creditsMax: r.credits_max ?? undefined,
    },
  }));
}

export interface EventDefinition {
  id: number;
  delayDays: number | null;
}

// Event definitions listening on a given event type: active and not removed.
export async function listActiveEventDefs(
  eventType: string,
): Promise<EventDefinition[]> {
  const rows = await db
    .selectFrom("notification_definitions")
    .select(["id", "delay_days"])
    .where("type", "=", "event")
    .where("event_type", "=", eventType)
    .where("active", "=", 1)
    .where("removed", "=", 0)
    .execute();

  return rows.map((r) => ({ id: r.id, delayDays: r.delay_days }));
}

export interface DefinitionSummary {
  id: number;
  type: "filter" | "csv" | "event";
  active: boolean;
  removed: boolean;
}

export async function findById(id: number): Promise<DefinitionSummary | null> {
  const row = await db
    .selectFrom("notification_definitions")
    .select(["id", "type", "active", "removed"])
    .where("id", "=", id)
    .executeTakeFirst();

  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    active: row.active !== 0, // MySQL returns BOOLEAN columns as 0/1
    removed: row.removed !== 0,
  };
}

export async function setActive(id: number, active: boolean): Promise<void> {
  await db
    .updateTable("notification_definitions")
    .set({ active })
    .where("id", "=", id)
    .execute();
}

export async function setRemoved(id: number, removed: boolean): Promise<void> {
  await db
    .updateTable("notification_definitions")
    .set({ removed })
    .where("id", "=", id)
    .execute();
}
