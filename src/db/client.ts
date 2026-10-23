// Central database client (libSQL / SQLite protocol).
//
//   Local development:  DATABASE_URL=file:./dev.db        (a file on disk)
//   Production/Vercel:  DATABASE_URL=libsql://<db>.turso.io  + DATABASE_AUTH_TOKEN=<token>
//
// Vercel's filesystem is read-only/ephemeral, so a local file cannot be the
// production database. The client is created lazily so a missing/bad
// configuration fails at first query, not at import time.
import "server-only";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

type DrizzleDatabase = LibSQLDatabase<typeof schema>;

declare global {
  // eslint-disable-next-line no-var
  var __maLibsql: Client | undefined;
  // eslint-disable-next-line no-var
  var __maDrizzle: DrizzleDatabase | undefined;
}

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (url) return url;
  if (process.env.VERCEL === "1") {
    throw new Error(
      "DATABASE_URL is not set. On Vercel set DATABASE_URL to your Turso URL (libsql://…) and DATABASE_AUTH_TOKEN."
    );
  }
  return "file:./dev.db";
}

/** True when the database is a local file (backups/file tools apply). */
export function isLocalFileDb(): boolean {
  return databaseUrl().startsWith("file:");
}

function getDatabase(): DrizzleDatabase {
  if (global.__maDrizzle) return global.__maDrizzle;
  const url = databaseUrl();
  if (process.env.VERCEL === "1" && url.startsWith("file:")) {
    throw new Error(
      "DATABASE_URL points at a local file, which Vercel cannot persist. Use a hosted libSQL/Turso URL (libsql://…)."
    );
  }
  const client =
    global.__maLibsql ?? createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  global.__maLibsql = client;
  global.__maDrizzle = drizzle(client, { schema });
  return global.__maDrizzle;
}

export type DB = DrizzleDatabase;

export const db = new Proxy({} as DB, {
  get(_target, property) {
    const client = getDatabase();
    const value = Reflect.get(client, property, client) as unknown;
    return typeof value === "function" ? value.bind(client) : value;
  }
});
