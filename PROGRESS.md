# Mkenya Asili — build in progress

**Update:** the admin console is now substantially complete. Fifteen screens
are live — dashboard, designs, pieces, stock, orders, stories, featured
content, communities, members, artisans, impact, users, staff, roles,
profile and audit log. Queue (Phase 5), analytics (Phase 6) and settings
(Phase 7) remain. The public homepage (`/`) is finished.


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

- Full data model (32 tables — commerce, provenance, community, content
  and admin/permissions: users, sessions, password resets, communities,
  artisan profiles, designs, bracelets, inventory movements, story unlocks,
  journey events, orders, order items, ledger entries, impact initiatives,
  circle memberships, reward events, notifications, admin roles, admin user
  roles, admin audit log, content entries/media/categories/tags, featured
  slots, community members, community requests, reports, moderation actions,
  announcements) — `src/db/schema.ts`.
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

`npx next build` succeeds with no type errors, 64 routes compiled. The
full login → add-to-cart → checkout → real-DB-order flow has been driven
through an actual Chromium browser (Playwright), not simulated.

## Admin Phase 4 — featured content and members

Both features are live and both change what the public site shows, rather
than only changing a table.

**Featured content** (`/admin/featured`) — five curation slots (story,
piece, artisan, community, collection), six promotions each. A promotion is
a pointer at something with a life of its own, so the rule is applied at two
moments on purpose:

- *When the slot is set* — the target has to be promotable now: a published
  and live story, a piece still in stock, an active community (and an
  artisan whose community is active).
- *Afterwards* — the public read re-checks the same thing every request, so
  a promotion stops on its own when the piece sells, the story is archived,
  or the community goes back to being future.

The console never hides a stale promotion. A slot whose target has gone is
shown with the reason, not dropped, because a curation that silently loses
an entry is indistinguishable from a curation that was never made. Same for
the seeded SCHEDULED story: the promotion is correct and the site is not
showing it yet, and the screen says so.

- `src/lib/admin/featured.ts` — domain rules, resolution, ordering.
- `src/lib/queries/featured.ts` — the public read.
- Stories appear at the top of `/journal` and on the homepage.

**Members** (`/admin/members`) — the people a community works with, which
is a real-world relationship and not an account. Most have never
registered, so `userId` is optional.

Consent is the organising fact of the screen, not a column. A member record
says a community works with a named person; only some of them have agreed
to be named on the site. `createMember` cannot set it — consent starts
`false` and is only ever written by `setMemberConsent`, in both directions,
as its own audited action. The public community page filters on that
condition inside the query (`src/lib/queries/community.ts`), so there is no
version of that query that returns an unconsented name. Both numbers are
always on screen: the community's size and its publishable size are
different facts, and each is shown where it can't be mistaken for the
other.

A member cannot be moved between communities on edit — that would leave the
old community holding a record of someone no longer in it — and duplicate
email within one community is refused, because it is nearly always the same
person recorded twice.

- `src/lib/admin/members.ts` — domain rules.
- Public member list on `/communities/[slug]`, explained in place: "Only
  people who have agreed to be named publicly are listed on this page. The
  community works with many more."

**Not included:** the `community_requests` join-request queue. Approving a
request creates a community, and `communities.lat`/`lon` are both NOT NULL
with no default, so there is nothing to create. It needs a real decision
about what a join request supplies (a place with no coordinates yet) rather
than a placeholder.

Verified: `tsc --noEmit` clean, 217 tests pass, lint clean, `next build`
succeeds. The Phase 4 domain rules were additionally exercised against a
disposable database — 24 checks covering the consent default and both
directions of withdrawal, duplicate email, cross-community refusal, count
semantics, promotability refusals, slot capacity, ordering and renumbering,
and the dangling-reference case.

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

- `/artisan/dashboard` (artisan-role view of their own bracelets/earnings).
- `/admin/moderation/queue` (Phase 5 — reported content awaiting review).
- `/admin/analytics` (Phase 6 — reporting across sales, makers and
  communities).
- `/admin/settings` (Phase 7 — platform-wide configuration).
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
