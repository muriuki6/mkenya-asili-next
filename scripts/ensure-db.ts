/* eslint-disable no-console */
/**
 * Makes sure the database the app is about to use is ready.
 *
 *   npm run dev      -> `predev` runs this in "local" mode: if the local SQLite
 *                       file is missing or has no tables (a fresh download),
 *                       it creates the tables and loads the starter catalogue.
 *                       A database that already has tables is never touched.
 *   Vercel build     -> `vercel-build` runs this in "remote" mode: applies the
 *                       additive migrations to the hosted (Turso) database.
 *                       It never seeds a remote database: starter data includes
 *                       demo accounts and must not be loaded into production.
 */
import { createClient } from "@libsql/client";
import { execSync } from "child_process";

const mode = process.argv[2] ?? "local";
const url = process.env.DATABASE_URL ?? "file:./dev.db";
const isFile = url.startsWith("file:");
const run = (cmd: string) => execSync(cmd, { stdio: "inherit", env: process.env });

async function tableNames(): Promise<Set<string>> {
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  try {
    const r = await client.execute("select name from sqlite_master where type = 'table' and name not like 'sqlite_%'");
    return new Set(r.rows.map((row) => String(row.name)));
  } finally {
    client.close();
  }
}

// Tables the site cannot run without. If a local database lacks any of them it
// is behind on migrations (e.g. made by an older version of the project).
const REQUIRED = ["users", "communities", "bracelets", "orders", "payments", "designs"];

async function main() {
  if (mode === "remote") {
    if (isFile) {
      console.log("[ensure-db] DATABASE_URL is a local file; skipping migrations during this build.");
      return;
    }
    console.log("[ensure-db] Applying migrations to the hosted database...");
    run("npx tsx scripts/migrate.ts");
    return;
  }

  if (!isFile) {
    console.log("[ensure-db] Using a hosted database; not creating anything locally.");
    return;
  }
  const tables = await tableNames();
  if (tables.size === 0) {
    console.log("[ensure-db] No tables found in", url, "- creating them and loading the starter catalogue.");
    run("npx tsx scripts/migrate.ts");
    run("npx tsx scripts/seed.ts");
  } else if (REQUIRED.some((t) => !tables.has(t))) {
    console.log("[ensure-db] Existing database is missing tables (" + REQUIRED.filter((t) => !tables.has(t)).join(", ") + "); applying the additive migrations. Your rows are not touched.");
    run("npx tsx scripts/migrate.ts");
    return;
  } else {
    return; // up to date: leave it alone
  }
  console.log("[ensure-db] Ready. Demo logins are listed in README.md.");
}

main().catch((e) => {
  console.error("[ensure-db] failed:", e);
  process.exit(1);
});
