# Deploying to Vercel with Turso

Vercel's filesystem is read-only/ephemeral, so the old local SQLite file cannot be the production database.
The app now talks to **Turso** (hosted SQLite, same SQL and same schema) through `@libsql/client`.
Local development still uses a plain file (`DATABASE_URL=file:./dev.db`).

## One-time setup
1. Install the CLI and sign up: `curl -sSfL https://get.tur.so/install.sh | bash`, then `turso auth signup`.
2. Create the database (pick a region near Nairobi, e.g. Europe/Frankfurt or Johannesburg if offered):
   `turso db create mkenya-asili`
3. Get the URL and a token:
   `turso db show mkenya-asili --url`
   `turso db tokens create mkenya-asili`
4. Create the tables in Turso (from this project folder):
   `DATABASE_URL="libsql://…" DATABASE_AUTH_TOKEN="…" npm run db:migrate`
5. First time only, load the starter catalogue **into the empty Turso database**:
   `DATABASE_URL="libsql://…" DATABASE_AUTH_TOKEN="…" npm run db:seed`
   (The seed refuses to run on a database that already has records unless you pass `--force`; do not force it on live data.)
6. In Vercel → Project → Settings → Environment Variables add: `DATABASE_URL`, `DATABASE_AUTH_TOKEN`,
   `JWT_SECRET` (a long random value), and the payment variables from `.env.example` when ready.
7. Redeploy.

## The site's address

The site detects its public address at request time. It uses `SITE_URL` or the
legacy `NEXT_PUBLIC_SITE_URL` override first, then Vercel's production domain,
then the address used for the request, and finally the deployment URL. Keep
Vercel's **Automatically expose System Environment Variables** enabled so the
production domain is detected. If it is disabled, the request address is used
as the fallback. To force a particular address, set `SITE_URL` in Vercel and
redeploy.

When you add or change the production custom domain in Vercel, the detected
production address follows it without a code change. An NFC tag that has
already been written keeps its original address; changing the domain does not
update existing tags. Write tags once the domain is settled, or keep the old
address working.

## Moving existing local data (optional)
If you have real records in your local `dev.db` that you want in production:
`turso db create mkenya-asili --from-file dev.db` (this creates the database from the file; use it instead of steps 2, 4 and 5).
Back up `dev.db` first.

## Notes
- Database Management → Backups/Explorer/SQL tools work on a local file only; with Turso they show a notice. Use the Turso dashboard/CLI for inspection and backups.
- Product photos are stored in the database (design_images), so they work on Vercel without a file disk.
- Concurrent writes: payment status changes and checkout retry automatically if the database is momentarily busy; they stay compare-and-swap protected.
- Run migrations before deploying code that needs new tables: `npm run db:migrate` with the Turso variables.

## Local development (no manual database steps)
`npm run dev` first runs `scripts/ensure-db.ts`: if `dev.db` is missing or empty (a fresh download), it creates the tables and loads
the starter catalogue (demo logins are in README.md). An existing database that already has its tables is left untouched; if it is
missing core tables the additive migrations are applied (your rows are not changed). Manual equivalents: `npm run db:setup`, `npm run db:migrate`.

## Vercel build
`vercel-build` applies the additive migrations to the Turso database before building. It never seeds production.
**Set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` for Production (and Preview) in Vercel before deploying.**
Create your own admin account in production: seed data contains demo accounts with published passwords. Load the starter catalogue
once with `db:seed` against Turso only if you want it, then immediately change the demo passwords (or delete those users).
