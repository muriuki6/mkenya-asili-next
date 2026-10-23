import "server-only";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

/**
 * Where the database tools find the database.
 *
 * The path comes from the same environment variable the application's own
 * client uses and is never accepted from the browser. Everything the database
 * area opens is opened READ-ONLY: it is a separate handle from the app's
 * read-write one, so no bug in these tools can write to the live database.
 */
export const DB_PATH = process.env.DATABASE_URL?.replace(/^file:/, "") ?? path.join(process.cwd(), "dev.db");

export type ReadonlyDb = import("better-sqlite3").Database;

let handle: ReadonlyDb | undefined;

export function readonlyDb(): ReadonlyDb {
  if (handle && handle.open) return handle;
  handle = new Database(DB_PATH, { readonly: true, fileMustExist: true });
  handle.pragma("query_only = ON");
  return handle;
}

export function fileSizes(): { main: number; wal: number } {
  const size = (p: string) => {
    try {
      return fs.statSync(p).size;
    } catch {
      return 0;
    }
  };
  return { main: size(DB_PATH), wal: size(`${DB_PATH}-wal`) };
}

export function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}
