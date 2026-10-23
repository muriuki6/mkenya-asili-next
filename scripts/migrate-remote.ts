/* eslint-disable no-console */
/**
 * Applies `src/db/migrations` to the hosted libSQL (Turso) database.
 *
 * This is the production counterpart of `npm run db:migrate`, which targets the
 * local `./dev.db` file. Both read the same SQL folder and record what they
 * applied in `__drizzle_migrations`, so a database that was migrated locally
 * and one that was migrated here stay in step.
 *
 * The migrator is additive: it applies journal entries the target has not
 * recorded yet and never drops, rewrites or re-runs a recorded migration.
 *
 *   TURSO_DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… npm run db:migrate:remote
 */
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "path";

const REMOTE_URL = /^(libsql|https?):\/\//i;

async function main() {
  const url = process.env.TURSO_DATABASE_URL ?? process.env.LIBSQL_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN ?? process.env.LIBSQL_AUTH_TOKEN ?? undefined;

  if (!url) {
    console.error(
      "TURSO_DATABASE_URL is not set. This script only migrates the hosted database; " +
        "use `npm run db:migrate` for the local ./dev.db file."
    );
    process.exit(1);
  }
  if (!REMOTE_URL.test(url)) {
    console.error(
      `TURSO_DATABASE_URL must be a remote libSQL URL (libsql://… or https://…), got: ${url}. ` +
        "Use `npm run db:migrate` for a local file."
    );
    process.exit(1);
  }
  if (!authToken && !/^http:\/\/(localhost|127\.0\.0\.1)/i.test(url)) {
    console.error("TURSO_AUTH_TOKEN is not set. Create one with `turso db tokens create <database-name>`.");
    process.exit(1);
  }

  const folder = path.resolve(process.cwd(), "src/db/migrations");
  const client = createClient({ url, authToken });
  const db = drizzle(client);

  try {
    console.log(`Applying migrations to ${url} …`);
    await migrate(db, { migrationsFolder: folder });
    console.log("Migrations are up to date.");
  } finally {
    client.close();
  }
}

main().catch((error) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
