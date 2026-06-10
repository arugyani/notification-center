import { Kysely, MysqlDialect, sql } from "kysely";
import { createPool } from "mysql2";
import { config } from "@/config";
import type { Database } from "./types";

const pool = createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.name,
  connectionLimit: 10,
  timezone: "Z",
});

export const db = new Kysely<Database>({
  dialect: new MysqlDialect({ pool }),
});

export async function pingDb(): Promise<void> {
  await sql`SELECT 1`.execute(db); // Util func for health check
}
