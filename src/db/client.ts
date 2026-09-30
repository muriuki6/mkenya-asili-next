// Central database client. Keep driver initialization lazy: opening the local
// WAL database can fail on Vercel's read-only function filesystem before a
// page has a chance to isolate an optional database-backed section.
import "server-only";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";

type SqliteDatabase = import("better-sqlite3").Database;
type DrizzleDatabase = ReturnType<typeof drizzle<typeof schema>>;

declare global {
  // eslint-disable-next-line no-var
  var __maSqlite: SqliteDatabase | undefined;
  // eslint-disable-next-line no-var
  var __maDrizzle: DrizzleDatabase | undefined;
}

const dbPath =
  process.env.DATABASE_URL?.replace(/^file:/, "") ??
  path.join(process.cwd(), "dev.db");

function getDatabase(): DrizzleDatabase {
  if (global.__maDrizzle) return global.__maDrizzle;

  if (process.env.VERCEL === "1") {
    throw new Error(
      "Database access is not configured for Vercel: this app uses a local better-sqlite3 file, which is not a durable writable database in Vercel Functions. Migrate the Drizzle schema to a hosted database and configure its connection before enabling database-backed routes."
    );
  }

  const sqlite = global.__maSqlite ?? new Database(dbPath);

  // WAL needs writable sidecar files. Vercel's deployment bundle is read-only,
  // so don't try to change the bundled snapshot's journal mode at startup.
  if (process.env.VERCEL !== "1") sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  global.__maSqlite = sqlite;
  global.__maDrizzle = drizzle(sqlite, { schema });
  return global.__maDrizzle;
}

export type DB = DrizzleDatabase;

// Accessing `db` does not open SQLite; the first query initializes it. That
// lets pages catch a database failure at the boundary of optional live data.
export const db = new Proxy({} as DB, {
  get(_target, property) {
    const client = getDatabase();
    const value = Reflect.get(client, property, client) as unknown;
    return typeof value === "function" ? value.bind(client) : value;
  }
});
