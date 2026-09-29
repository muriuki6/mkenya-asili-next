# Mkenya Asili — build in progress

**Update:** the homepage (`/`) is now finished — see "Homepage" below. Admin
console pages are partially built (communities/artisans/designs/bracelets
CRUD works; orders/impact/users CRUD is what's left) and paused mid-way at
your request.


This is a snapshot of a real, working Next.js application, handed over
mid-build at your request. It is **not the full scope yet** — see "Not yet
built" below — but everything listed under "Working now" actually runs,
is backed by the SQLite database, and has been exercised end-to-end
(including with a real headless browser driving the UI, not just curl).

## Tech stack (and why)

- **Next.js 14 (App Router) + TypeScript** — server components, server
  actions, middleware.
- **Drizzle ORM + better-sqlite3** instead of Prisma. Prisma's engine
  binaries download from `binaries.prisma.sh`, which this build
  environment's network policy blocks; Drizzle + better-sqlite3 installs
  entirely from the npm registry and GitHub release assets, both of which
  are reachable, and it's a fully real, typed, SQL-backed ORM, not a
  workaround. Swapping to Postgres later means changing `src/db/client.ts`'s
  driver and `drizzle.config.ts`'s dialect — the schema itself is portable.
- **Custom auth**: bcrypt password hashing, JWT sessions (via `jose`,
  Edge-safe) backed by a real `sessions` table, so logout/revocation is
  authoritative, not just a client-side cookie clear. No NextAuth, to avoid
  a heavy dependency and version-compatibility risk.
- **No `next/font/google`**: Google Fonts isn't reachable from this
  environment's network either, so the UI uses safe, license-free system
  font stacks. This also means the app has zero external network
  dependency at runtime.
- Tailwind CSS, using the same maroon/gold/cream design language as the
  earlier design artifact.

## Working now (built, wired to the DB, and tested)

- Full data model (16 tables: users, sessions, communities, artisans,
  designs, bracelets, story unlocks, journey events, orders, order items,
  ledger entries, impact initiatives, circle memberships, reward events,
  notifications, password resets) — `src/db/schema.ts`.
- Seed data matching the real prototype recording (MB001 "Warrior's Pride",
  Naisula Sankei, Kajiado, etc.), plus enough additional bracelets,
  artisans, communities and orders to exercise search/filter/sort and the
  impact ledger meaningfully — `scripts/seed.ts`.
- **Auth**: register, login, logout, forgot/reset password (the reset link
  is shown on-screen since no email provider is configured — see the
  README to be written for how to wire one in), change password, edit
  profile.
- **Shop**: search, filter by community/collection, sort, pagination, all
  via real GET query params (works without JS).
- **Product detail**: story-first layout (artisan → culture → product),
  real add-to-cart.
- **Cart**: cookie-backed (each bracelet is a unique one-off unit), remove
  item, real subtotal.
- **Checkout → Order**: a real synchronous DB transaction — creates the
  order, marks each bracelet SOLD, writes the artisan/platform/community
  ledger split, re-checks stock inside the transaction so two people can't
  buy the same one-of-a-kind bracelet.
- **Account area**: overview, order list + detail, notifications (mark
  one/all read), profile + password settings.
- **Bracelet passport / certificate / gift-story pages**, driven entirely
  by bracelet status: in-stock → teaser; sold-but-not-activated → real
  "Tap to activate" action (writes journey events, unlocks stories, awards
  points, sends a notification); activated → full passport with real
  per-bracelet impact split, journey timeline, and a working share action
  (clipboard + a one-time reward).
- **Communities**: list (active/future) and detail pages with real
  artisans, designs and impact initiatives.
- **Asili Circle**: join, points balance and tier computed from real
  reward events, activity feed.
- Role-aware navbar, notification bell (dropdown, mark read), mobile
  bottom tab bar, middleware-based route protection
  (`/account`, `/checkout`, `/artisan`, `/admin`) with a second,
  authoritative DB check in every protected Server Component.

`npx next build` succeeds with no type errors, 22 routes compiled. The
full login → add-to-cart → checkout → real-DB-order flow has been driven
through an actual Chromium browser (Playwright), not simulated.

## Homepage (`/`) — finished

- `src/app/page.tsx` — server component, entirely real data, no placeholders:
  - Hero copy + CTAs ("Shop the collection", "See a real passport").
  - An interactive canvas bracelet (`src/components/home/HeroBracelet.tsx`)
    rendered from a **real bracelet's actual bead colours** pulled from the
    database (preferring one that's already activated, e.g. MB001) — not a
    stock image or invented pattern. Drag to spin it; tap the NFC plate to
    navigate to that bracelet's real `/bracelet/[code]` passport page.
    Verified with Playwright: dragging works, and clicking the plate
    actually navigates.
  - "Why it matters" — the six questions from the concept note.
  - "Newest in the collection" — 4 real in-stock bracelets via
    `getShopListing()`, using the same `ProductCard` as `/shop`.
  - "Real, live numbers" — artisans supported / partner communities /
    bracelets sold / total value, computed live via `getImpactSummary()`
    (the same query the `/impact` page uses) — these numbers change as
    real orders are placed, they are not hard-coded.
  - Active communities teaser via `getAllCommunities()`.
  - Asili Circle call-to-action.
- `src/lib/queries/home.ts` — `getFeaturedBracelet()`.
- Checked responsive at 1360px and 390px (no horizontal overflow at either).
- `npx next build` passes with the homepage included.

## Not yet built

- `/impact` page (the query helpers in `src/lib/queries/impact.ts` are
  already written and correct; the page itself isn't wired up yet).
- `/artisan/dashboard` (artisan-role view of their own bracelets/earnings).
- `/admin/*` — communities/artisans/designs/bracelets/orders/impact/users
  CRUD console (this is the largest remaining piece).
- The creative home page (`/` is currently a placeholder).
- `README.md` with full setup/deployment instructions (this file is a
  stand-in for now).

## Running this snapshot

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Demo accounts (after seeding):

| Role | Email | Password |
|---|---|---|
| Admin | admin@mkenyaasili.com | Admin1234! |
| Artisan | naisula@mkenyaasili.com | Artisan1234! |
| Customer | amina@example.com | Customer1234! (owns MB001) |
