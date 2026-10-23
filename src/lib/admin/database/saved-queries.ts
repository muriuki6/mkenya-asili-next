import "server-only";
import fs from "fs";
import path from "path";
import crypto from "crypto";

/**
 * Saved queries live in a small JSON file, one list per administrator, NOT in
 * the database. Storing them in a table would need a schema change, which this
 * work is not allowed to make without approval; a file outside `public/` is
 * private to the server and needs none.
 */
const FILE = path.join(process.env.DB_CONSOLE_DIR ?? path.join(process.cwd(), "data", "db-console"), "saved-queries.json");
export type Saved = { id: string; name: string; sql: string; createdAt: string };
const MAX_PER_USER = 50;

function readAll(): Record<string, Saved[]> {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
}
function writeAll(all: Record<string, Saved[]>) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true, mode: 0o700 });
  const tmp = `${FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(all, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, FILE);
}

export const listSaved = (userId: string): Saved[] => readAll()[userId] ?? [];

export function addSaved(userId: string, name: string, sql: string): Saved {
  const all = readAll();
  const mine = all[userId] ?? [];
  if (mine.length >= MAX_PER_USER) throw new Error(`You can keep up to ${MAX_PER_USER} saved queries. Delete one first.`);
  const item: Saved = { id: crypto.randomUUID(), name: name.trim().slice(0, 80), sql: sql.slice(0, 20_000), createdAt: new Date().toISOString() };
  all[userId] = [item, ...mine];
  writeAll(all);
  return item;
}

export function removeSaved(userId: string, id: string): boolean {
  const all = readAll();
  const mine = all[userId] ?? [];
  const next = mine.filter((s) => s.id !== id);
  if (next.length === mine.length) return false;
  all[userId] = next;
  writeAll(all);
  return true;
}
