import type { ColumnType, Generated } from "kysely";

// Creating a JSON type here to allow different data types across
// SELECT, INSERT, and UPDATE
type Json<T> = ColumnType<T, string | null, string | null>;

// Creating a Boolean type here to reconcile with serialized MySQL booleans
type Bool = ColumnType<number, boolean | number, boolean | number>;

export interface AccountsTable {
  id: number;
  country: string;
  policy: string;
  relationship_status: string;
  credits: number;
}

export interface NotificationDefinitionsTable {
  id: Generated<number>;
  type: "filter" | "csv" | "event";
  headline: string;
  subheadline: string | null;
  icon_url: string | null;
  link: string | null;
  active: Bool;
  removed: Bool;

  // event
  event_type: string | null;
  delay_days: number | null;

  // filter
  filter_countries: Json<string[] | null>;
  filter_policies: Json<string[] | null>;
  filter_statuses: Json<string[] | null>;
  credits_min: number | null;
  credits_max: number | null;

  // csv
  send_date: Date | null;

  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface NotificationInstancesTable {
  id: Generated<number>;
  definition_id: number;
  account_id: number;
  went_live_at: Date;
  dedup_key: string | null;
  clicked: Bool;
  clicked_at: Date | null;
  created_at: Generated<Date>;
}

export interface Database {
  accounts: AccountsTable;
  notification_definitions: NotificationDefinitionsTable;
  notification_instances: NotificationInstancesTable;
}
