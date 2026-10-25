# Deploying Mkenya Asili to Vercel

This is a **dynamic** Next.js application: every page reads the session cookie,
the cart cookie and the database. It is deployed as a normal Next.js server
application (`next build` + Vercel Functions), not as a static export. The root
layout declares `export const dynamic = "force-dynamic"` so no route is
prerendered at build time — `next build` therefore needs no database access and
cannot fail on a missing connection.

## 1. Database: hosted libSQL (Turso)

The app speaks one protocol — libSQL — through `@libsql/client`:

| Environment | Connection |
| --- | --- |
| Local development | `file:./dev.db` (the existing local SQLite file, unchanged) |
| Vercel production | `libsql://…` Turso database + auth token |

Why Turso/libSQL and not Postgres: the Drizzle schema (`src/db/schema.ts`) and
all nine migration files under `src/db/migrations` are SQLite. libSQL is a
SQLite fork with the same file format and SQL, so the schema, migrations and
queries are reused **as they are** — no dialect change, no schema rewrite.
Moving to Postgres/MySQL would require a full schema conversion and a rewritten
migration history, which is a project of its own and was deliberately not done
here.

### Create the database (once)

```bash
turso auth login
turso db create mkenya-asili          # prints the libsql:// URL
turso db tokens create mkenya-asili   # prints the auth token
```

Both values go into the Vercel project's environment variables (see §3). They
are credentials: never commit them, never put them in `.env.example`.

### Apply the schema

```bash
TURSO_DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… npm run db:migrate:remote
```

This runs the same `src/db/migrations` SQL as the local `npm run db:migrate`,
recording what it applied in `__drizzle_migrations`. It is additive: it applies
only journal entries the target has not recorded, and never drops or re-runs a
recorded migration.

### Transfer existing local data (once, after migrating)

```bash
TURSO_DATABASE_URL=libsql://… TURSO_AUTH_TOKEN=… npm run db:transfer
```

What it does, and what it deliberately does not do:

- opens `./dev.db` **read-only** (set `LOCAL_DATABASE_URL=file:./other.db` to
  read a different file);
- copies every site table, parents before children;
- inserts with `ON CONFLICT DO NOTHING`, so anything already in production —
  orders, accounts, sessions — is **never overwritten**;
- never deletes, truncates or alters the local file;
- refuses to run if the target schema is incomplete (it tells you to run
  `db:migrate:remote` first).

Run it as often as you like; a second run only fills in rows the target does
not have yet. Verify afterwards by comparing row counts per table, which the
script prints.

### Re-running migrations later

- Local: `npm run db:migrate` (unchanged workflow, still uses better-sqlite3).
- Production: `TURSO_DATABASE_URL=… TURSO_AUTH_TOKEN=… npm run db:migrate:remote`.
- `drizzle-kit generate` is unaffected by any of this (it never opens a
  connection). With `TURSO_DATABASE_URL`/`TURSO_AUTH_TOKEN` set,
  `drizzle-kit push`/`drizzle-kit migrate` also target Turso via
  `driver: "turso"` in `drizzle.config.ts`.

## 2. Vercel project

Either connect the repository in the dashboard, or use the CLI (already logged
in for this machine):

```bash
vercel link            # associate this folder with the mkenya-asili project
vercel --prod          # deploy to production
```

Project settings that matter:

- **Framework preset**: Next.js (auto-detected).
- **Build command**: `npm run build` (the default).
- **Node version**: 20.x or 24.x — the libSQL client is a native Node module.
- No `output: "export"` anywhere: `next.config.mjs` configures only
  `serverActions.bodySizeLimit`, `reactStrictMode` and
  `experimental.serverComponentsExternalPackages`
  (`@libsql/client`, `libsql`, `better-sqlite3`).

## 3. Environment variables (Vercel → Project → Settings → Environment Variables)

| Variable | Required | Purpose |
| --- | --- | --- |
| `JWT_SECRET` | yes (Production + Preview) | Signs session tokens. Must match across deployments or every session is invalidated. |
| `TURSO_DATABASE_URL` | yes (Production) | Hosted libSQL URL, e.g. `libsql://mkenya-asili-<org>.turso.io`. |
| `TURSO_AUTH_TOKEN` | yes (Production) | Token for the hosted database. |
| `SITE_URL` | no | Optional explicit public origin. Normally leave unset; Vercel's production address is detected automatically. The legacy `NEXT_PUBLIC_SITE_URL` is also read as a fallback. |
| `NEXT_PUBLIC_USD_TO_KES` | yes | Display conversion rate. |
| `DATABASE_URL` | no | Local file override only (`file:./dev.db`). A remote value is treated as hosted, but prefer `TURSO_DATABASE_URL`. |

Local equivalents live in `.env` (copy from `.env.example`). `.env*` and
`dev.db*` are gitignored — credentials and database files are never committed.

On Vercel, keep **Automatically expose System Environment Variables** enabled
so the production domain is detected; if it is disabled, the request address
is the fallback. Set `SITE_URL` in Vercel and redeploy to force a specific
address. A written NFC tag keeps the address it was programmed with when the
domain changes, so write tags after the domain is settled or keep the old
address working.

## 4. How database failures behave

- **Not configured on Vercel** (`TURSO_DATABASE_URL` missing): the first query
  throws `DatabaseNotConfiguredError`, and the shared layout, header, homepage
  and checkout rethrow it — the request fails loudly with a message naming the
  missing variables instead of rendering a hollow signed-out page.
- **Configured but a query fails**: sections that were written to degrade
  (header navigation, notification bell, homepage bands) still fall back to
  their static content and log the error; auth, cart and catalogue routes fail
  visibly rather than pretending to be empty.
- **Build time**: no route touches the database, so `next build` succeeds
  without credentials.

## 5. Verification checklist

```bash
npm run lint            # ESLint
npx tsc --noEmit        # type check (no errors are suppressed)
npm test                # unit tests
npm run db:migrate      # local migrations are applied and consistent
npm run build           # production build must exit 0
VERCEL=1 npm run build  # same build as Vercel runs, without DB credentials
npm start               # then exercise /, /shop, /impact, /communities, /journal,
                        # /login, /register, /reset-password, /passports, /cart
```

Then, with the Turso variables set in Vercel:

```bash
vercel --prod
```

Confirm the deployment reports **Ready**, that the production URL serves the
homepage with live catalogue data, that login works, and that
`https://<prod>/impact` and `https://<prod>/communities` return 200 with real
rows. Do not consider the deployment done until those checks pass.
