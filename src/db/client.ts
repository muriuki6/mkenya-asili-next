// Central database client. Swapping to Postgres in production means
// replacing this file's driver (e.g. `drizzle-orm/node-postgres`) and the
// `provider`/`url` in drizzle.config.ts — application code that imports
// `db` from here does not need to change.

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";

declare global {
  // eslint-disable-next-line no-var
  var __maSqlite: Database.Database | undefined;
}

const dbPath =
  process.env.DATABASE_URL?.replace(/^file:/, "") ??
  path.join(process.cwd(), "dev.db");

const sqlite = global.__maSqlite ?? new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

if (process.env.NODE_ENV !== "production") {
  global.__maSqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });
export type DB = typeof db;
