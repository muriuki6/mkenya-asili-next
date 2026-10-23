/* eslint-disable no-console */
/**
 * Copies rows from the local SQLite database into the hosted libSQL database.
 *
 * Non-destructive by construction:
 *
 *  - the local database is opened **read-only**, so this script cannot alter it;
 *  - every insert is `INSERT … ON CONFLICT DO NOTHING`, so a row that already
 *    exists in production is never overwritten — running it twice, or against a
 *    database that already has live orders, only fills in what is missing;
 *  - it never deletes, truncates or migrates in place. The target schema must
 *    already exist (run `npm run db:migrate:remote` first).
 *
 * Tables are visited parents-first from the schema's own foreign keys, and each
 * batch defers foreign-key checks to commit so self-references inside a table
 * cannot fail mid-copy.
 *
 *   TURSO_DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… npm run db:transfer
 *
 * Set `LOCAL_DATABASE_URL=file:./some.db` to read from a different local file
 * than `./dev.db`.
 */
import Database from "better-sqlite3";
import { existsSync } from "fs";
import { createClient, type Client, type InValue } from "@libsql/client";
import path from "path";

type Sqlite = InstanceType<typeof Database>;

const REMOTE_URL = /^(libsql|https?):\/\//i;
/** Tables that belong to the migration bookkeeping, not to the site's data. */
const INTERNAL_TABLES = new Set(["__drizzle_migrations"]);
/** Keeps a single batch small enough for one HTTP round trip. */
const MAX_STATEMENTS_PER_BATCH = 250;
const MAX_BYTES_PER_BATCH = 6 * 1024 * 1024;

function quote(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

/** SQLite holds Buffers for BLOBs and numbers for everything else. */
function toValue(value: unknown): InValue {
  if (value === null || value === undefined) return null;
  if (Buffer.isBuffer(value)) return new Uint8Array(value);
  if (typeof value === "bigint") return value;
  if (value instanceof Uint8Array) return value;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  return String(value);
}

function dataTables(source: Sqlite): string[] {
  const rows = source
    .prepare(
      `select name from sqlite_master
       where type = 'table' and name not like 'sqlite_%' and name not in ('__drizzle_migrations')
       order by name`
    )
    .all() as { name: string }[];
  return rows.map((r) => r.name);
}

function parentTables(source: Sqlite, table: string): string[] {
  const rows = source.prepare(`pragma foreign_key_list(${quote(table)})`).all() as { table: string }[];
  return [...new Set(rows.map((r) => r.table).filter((t) => t !== table))];
}

/**
 * Parents before children. A dependency cycle (the schema has none today) is
 * broken by simply emitting the remaining tables in name order — the deferred
 * foreign-key check still catches a genuinely unsatisfiable reference.
 */
function orderTables(tables: string[], deps: Map<string, string[]>): string[] {
  const known = new Set(tables);
  const done = new Set<string>();
  const out: string[] = [];

  const visit = (table: string, path: string[]) => {
    if (done.has(table)) return;
    if (path.includes(table)) return;
    for (const dep of deps.get(table) ?? []) {
      if (known.has(dep)) visit(dep, [...path, table]);
    }
    done.add(table);
    out.push(table);
  };

  for (const table of tables) visit(table, []);
  return out;
}

async function targetColumns(client: Client, table: string): Promise<Set<string>> {
  const result = await client.execute(`PRAGMA table_info(${quote(table)})`);
  return new Set(result.rows.map((row) => String(row.name)));
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL ?? process.env.LIBSQL_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN ?? process.env.LIBSQL_AUTH_TOKEN ?? undefined;

  if (!url || !REMOTE_URL.test(url)) {
    console.error("TURSO_DATABASE_URL must be set to a remote libSQL URL (libsql://… or https://…).");
    process.exit(1);
  }
  if (!authToken && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(url)) {
    console.error("TURSO_AUTH_TOKEN is not set. Create one with `turso db tokens create <database-name>`.");
    process.exit(1);
  }

  const localPath = (process.env.LOCAL_DATABASE_URL ?? "file:./dev.db").replace(/^file:/, "");
  const localFile = path.resolve(process.cwd(), localPath);
  if (!existsSync(localFile)) {
    console.error(`Local database not found: ${localFile}`);
    process.exit(1);
  }

  const source = new Database(localFile, { readonly: true, fileMustExist: true });
  const client = createClient({ url, authToken });

  try {
    const tables = dataTables(source);
    if (tables.length === 0) {
      console.error(`No tables found in ${localFile}.`);
      process.exit(1);
    }

    // The target must already carry the schema; copying into an empty database
    // would fail halfway and say nothing useful.
    const missing: string[] = [];
    for (const table of tables) {
      const found = await client.execute({
        sql: "select name from sqlite_master where type = 'table' and name = ?",
        args: [table]
      });
      if (found.rows.length === 0) missing.push(table);
    }
    if (missing.length > 0) {
      console.error(
        "The hosted database is missing tables: " +
          missing.join(", ") +
          "\nRun `npm run db:migrate:remote` first — this script only copies rows, it never creates the schema."
      );
      process.exit(1);
    }

    const deps = new Map(tables.map((t) => [t, parentTables(source, t)]));
    const ordered = orderTables(tables, deps);

    console.log(`Reading ${tables.length} tables from ${localFile}`);
    console.log(`Copying into ${url} (existing rows are left untouched)\n`);

    let totalRows = 0;
    let totalInserted = 0;
    const problems: string[] = [];

    for (const table of ordered) {
      const columns = (source.prepare(`pragma table_info(${quote(table)})`).all() as { name: string }[]).map(
        (c) => c.name
      );
      const targetCols = await targetColumns(client, table);
      const missingCols = columns.filter((c) => !targetCols.has(c));
      if (missingCols.length > 0) {
        console.error(
          `Schema mismatch: ${table} is missing column(s) ${missingCols.join(", ")} on the hosted side. ` +
            "Run `npm run db:migrate:remote` first."
        );
        process.exit(1);
      }

      const rows = source.prepare(`select * from ${quote(table)}`).all() as Record<string, unknown>[];
      totalRows += rows.length;
      if (rows.length === 0) {
        console.log(`${table.padEnd(28)} 0 rows`);
        continue;
      }

      const columnList = columns.map(quote).join(", ");
      const placeholders = columns.map(() => "?").join(", ");
      const insertSql =
        `insert into ${quote(table)} (${columnList}) values (${placeholders}) on conflict do nothing`;

      let batch: { sql: string; args: InValue[] }[] = [
        { sql: "PRAGMA defer_foreign_keys = ON", args: [] }
      ];
      let batchBytes = 0;
      let inserted = 0;

      const flush = async () => {
        if (batch.length <= 1) return;
        const results = await client.batch(batch, "write");
        inserted += results.reduce((n, r) => n + r.rowsAffected, 0);
        batch = [{ sql: "PRAGMA defer_foreign_keys = ON", args: [] }];
        batchBytes = 0;
      };

      for (const row of rows) {
        const args = columns.map((c) => toValue(row[c]));
        const stmt = { sql: insertSql, args };
        batch.push(stmt);
        batchBytes += insertSql.length + columns.length * 24;
        if (batch.length > MAX_STATEMENTS_PER_BATCH || batchBytes > MAX_BYTES_PER_BATCH) {
          await flush();
        }
      }
      await flush();

      totalInserted += inserted;
      const skipped = rows.length - inserted;
      console.log(
        `${table.padEnd(28)} ${String(rows.length).padStart(6)} rows  ` +
          `${String(inserted).padStart(6)} copied  ` +
          (skipped > 0 ? `${skipped} already present` : "")
      );
      if (skipped < 0) problems.push(table);
    }

    console.log(`\nDone: ${totalInserted} of ${totalRows} local rows are present on the hosted database.`);
    if (totalInserted < totalRows) {
      console.log("Rows already present were left exactly as they were — nothing was overwritten.");
    }
    if (problems.length > 0) {
      console.error("Unexpected result for: " + problems.join(", "));
      process.exitCode = 1;
    }
  } finally {
    source.close();
    client.close();
  }
}

main().catch((error) => {
  console.error("Transfer failed:", error);
  process.exit(1);
});
