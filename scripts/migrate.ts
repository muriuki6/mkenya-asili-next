// Applies migrations to the database named by DATABASE_URL.
//   Local:  DATABASE_URL=file:./dev.db            (default)
//   Turso:  DATABASE_URL=libsql://<db>.turso.io DATABASE_AUTH_TOKEN=<token>
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import path from "path";

const url = process.env.DATABASE_URL ?? "file:./dev.db";
const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
const folder = path.resolve(process.cwd(), "src/db/migrations");

/**
 * Record migrations that were already applied by hand.
 *
 * A database that had a migration's tables created some other way (for example
 * `drizzle-kit push`) has the objects but no row in `__drizzle_migrations`, so
 * the migrator would try to create them again and stop with "already exists".
 * Where a migration creates tables and every one of them is already present, it
 * is recorded as applied instead of being re-run. Nothing is dropped or
 * rewritten. Migrations that only alter tables cannot be recognised this way
 * and are never skipped.
 */
async function baselineApplied() {
  const hasJournal = (await client.execute("select 1 from sqlite_master where name = '__drizzle_migrations'")).rows.length > 0;
  if (!hasJournal) return;
  const journal = JSON.parse(readFileSync(path.join(folder, "meta/_journal.json"), "utf8")) as {
    entries: { when: number; tag: string }[];
  };
  const lastRow = (await client.execute("select max(created_at) as t from __drizzle_migrations")).rows[0];
  const last = Number(lastRow?.t ?? 0);
  const tables = new Set(
    (await client.execute("select name from sqlite_master where type = 'table'")).rows.map((r) => String(r.name))
  );

  for (const entry of journal.entries) {
    if (entry.when <= last) continue;
    const sql = readFileSync(path.join(folder, `${entry.tag}.sql`), "utf8");
    const created = [...sql.matchAll(/CREATE TABLE `([^`]+)`/g)].map((m) => m[1]);
    if (created.length === 0 || !created.every((t) => tables.has(t))) break;
    await client.execute({
      sql: "insert into __drizzle_migrations (hash, created_at) values (?, ?)",
      args: [createHash("sha256").update(sql).digest("hex"), entry.when]
    });
    console.log(`Recorded ${entry.tag} as already applied (its tables exist).`);
  }
}

async function main() {
  await baselineApplied();
  await migrate(drizzle(client), { migrationsFolder: folder });
  console.log("Migrations applied to", url.startsWith("file:") ? url : url.replace(/\/\/.*@?/, "//…"));
  client.close();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
