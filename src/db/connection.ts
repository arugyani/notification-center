import { Kysely, MysqlDialect } from "kysely";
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
});

export const db = new Kysely<Database>({
  dialect: new MysqlDialect({ pool }),
});
