# UI/UX pass (admin + shop)

- Admin canvas: warm glow + woven dot pattern; every page title sits in a banded card with a red spine
  (and a bead motif on wide screens). New/edit pages get the same band.
- Panels, tiles, form cards, table cards, raised list rows with hover lift and a red hover accent.
- Content rises into place on load (respects prefers-reduced-motion).
- Profile: identity header with photo, tabs-free card layout, roles as tiles, permissions as
  grouped cards with held/total progress bars.
- Users, Staff, Members: avatars (photo or initials). Stock: stat cards. Empty states: bead mark.
- Sidebar: Dashboard only active on /admin; no stray shadow on phones.
- Phones: no sideways page scroll (tables scroll inside their card), 16px form fields, 3-up stat row.
- Tablet: bead motif hidden where it would collide with text.
- Shop cards: lift, soft shadow and focus ring on hover/focus.
- Avatars everywhere: header, dropdown, admin sidebar, profile, lists.
Files: src/app/globals.css (end of file), components/ui/UserAvatar.tsx, EmptyState.tsx, and the pages above.

## Reference-image pass (public pages + admin)

- PageHeader gained an `aside` slot (photo or live figures beside the headline) used by Communities,
  Impact, Passports and the empty Cart.
- Communities: filter pills (All / Active / Documented for later), working search, image-led cards with
  status chip, county, maker count (from the database) and a "View community" link.
- Impact: the four live figures now sit inside the dark hero (still computed from real orders).
- Passports: photo hero with a "latest passport" card from the real register; rounded record cards.
- Register: split layout with a photograph. Sign-in: centred card on a patterned ground.
  Both have a show/hide password button (PasswordInput) wired to the field's hint/error ids.
- Cart: empty state with photograph and three plain facts; cart rows show each design's own uploaded
  photograph (falling back to the drawn colourway); summary is a card.
- Admin audit log: search, avatars, colour-and-text action chips, field-by-field before -> after changes.
- Admin members: consent shown with a tick/circle and words, not colour alone; pill action buttons.
- Admin communities: future communities dimmed; fixed "County County".
- Page-title bands now use a bead thread along the bottom edge instead of side beads (no overlap with buttons).
Not added because they would need data or features that do not exist: "Remember me", audit export, global admin search.

## Round 3 — matched to the supplied reference images

**Admin shell** (`AdminSidebar`, `AdminChrome`, `AdminShell`, new `AdminIcon`, `AdminCommandPalette`, `FilterBar`)
- Charcoal rail washed with red, round red logo, solid icons, red-gradient pill for the active item, SHOP / CONTENT / COMMUNITIES labels, account card with chevron at the foot.
- Top bar: "Search anything… ⌘K" pill (a real palette: every section you may open, plus "search <list> for …" using each list's own `?q=`), bell with the recent-entries badge, avatar menu (Your access, Account settings, View site, Sign out), breadcrumb with home icon ("Admin › Your access › Profile").
- Blush canvas, white 20px cards, icon-circle headings, red pill buttons, pill tabs and chips (`.admin-pill`, `.admin-chip`).

**Admin pages**
- Profile: dark-red banner (SUPER ADMIN pill, camera "Change photo"), Your access, Account (Name / Email / State with ACTIVE pill), Roles held (count pill), Permissions, recent activity, and the "Secure Access" side card.
- Audit log: search + All actions / All users / date-range filters, real **Export** (CSV, filtered exactly like the screen, formula-safe), Date & time / User / Action / Resource / Details.
- Communities: search + county + status filters, count, image cards with status chip and "View details →".
- Members: All / Consented / Not consented pills, search + community filter, avatar table, green/red consent chips, "···" row menu, "Showing 1–n of N".

**Public**
- Communities: photograph running off the right edge with a soft fade, pill tabs, icon search, four-up cards with status chip and "View community →".
- Impact: savanna backdrop, borderless 2×2 figures, new **Recent impact activity** table from the real initiatives.
- Passports: "Search the passport register" band, plain what-it-is / what-it-is-not card.
- Register / Sign in: placeholders, sentence-case labels with *, softer fields. Warmer ivory across the site; active nav item is red.

**Not built, deliberately:** "Remember me" (sessions have no such mode), an "Upcoming" tab separate from "Documented" (only two statuses exist).

## Round 4 — new reference sheets
- Three supplied photographs added (`feat-beadwork-set`, `hero-sunset-woman`, `feat-handbag`) and listed on the credits page as "Supplied by Mkenya Asili". Used on Impact and Circle (sunset backdrop) and Collections (set photo).
- Collections: editorial header + category pills. Account: pill tabs, "Welcome back" heading, dark-red passport banner, stat cards.

## Latest round (payments, database management, production essentials)

- **Database Management** (`/admin/database`, super admin only): overview, explorer, read-only SQL console (separate read-only connection, 8s timeout, credential columns masked), verified backups, activity, CSV/schema export. No write mode; restore is instructions only.
- **Payments**: M-Pesa STK Push and card hosted checkout wired in; customer payment panel; `/admin/payments`; order guard; refund records. Migration `0009` (additive tables only). See `PAYMENTS.md`.
- **Production essentials**: privacy, terms, cookies, contact (only when business details are configured), consent banner (only when analytics configured), robots, sitemap, manifest, icons, error pages, security headers, sticky mobile buy bar. Legal pages are factual drafts needing lawyer review.
- **Visuals**: six supplied photographs added and used on the communities page and home story.
- Tests: 481 passing; `tsc` and `next lint` clean; `next build` succeeds.

## Visual pass from the reference images

- Maroon announcement bar above the header (desktop/tablet, every page except the home page), search icon in the header (not on the home page), warm paper background.
- New `photo` option on `PageHeader` (photo on the right fading into the paper), used on Communities, Collections, Passports and Impact; Impact is now the light reference layout with a stats card.
- The home page's opening screen (the bracelet hero) is deliberately left exactly as it was: no announcement bar, no search icon and no copy changes there. The Shop hero uses the supplied beadwork flat-lay.
- Collections page gains a "Beadwork beyond the bracelet" gallery using the supplied earrings, collar and handbag photos, captioned as craft photography, not as items for sale.
- Not done on purpose: the supplied earrings, necklace and handbag photos were NOT attached to product records, because no such products exist in the catalogue and creating them would mean inventing products and prices.

## UI/UX prompt pass (cream and burgundy system)

- Palette already matches the prompt (ivory #FAF7F1 / #F8F4ED, border #E9E1D7, burgundy #B92736); the decorative body gradient was removed so backgrounds are flat cream.
- Admin: stat tiles, filter pills and the cream sidebar are in place on Dashboard, Orders, Stock and Payments; Payments now has a card icon in the sidebar.
- Account settings keep every field and action, with the icon side-nav and pill tabs.
- Mobile menu drawer no longer leaks its shadow into the page when closed.
- Checks run: tsc, lint, 481 tests, build, and no horizontal overflow at 390 and 768px on the admin and account pages listed in the final report.

## Admin sidebar restored + public pages
- Admin sidebar restored to the dark charcoal rail (from the 2026-10-18 admin redesign); the externally modified light sidebar is not included.
- Home page first screen untouched. Public pages use flat cream backgrounds, photo heroes (Communities, Collections, Passports, Impact, Shop, Circle), no large red sections.

## Database: Turso (libSQL) for Vercel
- `src/db/client.ts` now uses `@libsql/client` + `drizzle-orm/libsql` (file URL locally, `libsql://` + token in production). All transactions are async; payment and checkout transactions retry on SQLITE_BUSY; checkout also compare-and-swaps each piece's stock.
- `scripts/migrate.ts` and `scripts/seed.ts` work against Turso. See `DEPLOY-VERCEL.md`.
- Database Management file tools are replaced by a notice when the database is remote.

## Living background (public site only)
- `SiteBackdrop` (fixed, slow-drifting sand curves, blush glow, beaded strand on the right edge) behind every public page; reduced-motion and print safe. Admin console untouched.
- Section bands made translucent so it shows through; header slightly more opaque; Journal pages given their missing page container.

## Home: bracelet record + community map
- "One piece, end to end" is now a grid of photo cards (maker, pattern, place, passport) plus a ledger card; photos supplied by the owner in `public/img/record-*.webp`. All text still comes from the piece's real records.
- Community map redone as two rounded cards: sand-toned Kenya with a focus glow, compass, pin chips, status pill, note box.

## Map with real county boundaries; Circle + journey sections
- Community map now draws Kenya's 47 counties (geoBoundaries, CC BY 4.0, simplified) with the selected community's county tinted; markers use the same projection.
- Home "Join the Asili Circle": icon-circle rows with chevrons, rounded journey card (hills, acacia, four pins), "Explore the Circle" link. Roadmap is now cream "Our journey" cards with icons instead of a red band.

## Restored: red admin sidebar, bead-lattice sign-in ground; database auto-setup
- Admin sidebar and rail CSS restored from the Oct 15 source checkpoint (charcoal rail washed with red, red active item).
- Sign-in ground restored to the ivory + faint bead lattice.
- `predev` creates/migrates the local database; `vercel-build` migrates the hosted database. See DEPLOY-VERCEL.md.

## Admin dashboard, sign-in layout, social sign-in, larger sidebar
- Admin dashboard restored to the red hero / blush canvas version.
- Sign-in page rebuilt as the split-screen layout with the woman photo (`SignInScreen`).
- **Google / Apple / Facebook sign-in** (`src/lib/oauth.ts`, `/api/auth/[provider]/start|callback`, `SocialButtons`).
  Standard authorization-code flow with a state cookie. A provider works only when its env vars are set
  (see `.env.example`); otherwise its button returns to the sign-in page with "not set up yet".
  Existing accounts are matched by provider-verified email; new ones are created as customers with an
  unusable random password (no schema change). Admin, suspended and deactivated accounts cannot use social sign-in.
  Register each redirect URI: `<site>/api/auth/<provider>/callback`. NOT tested against the real providers (no keys).
- Admin sidebar: icons 1.35rem to 1.75rem, link text 0.97rem to 1.1rem, larger group labels, brand and account text; rail 20rem wide.

## Calmer site background
SiteBackdrop simplified: warm ivory gradient, two soft drifting glows, faint bead-lattice only at the left/right edges. Removed the sand blobs and red dotted strands.

## Operations pass
See ADMIN-AUDIT.md (migration 0010, settings, delivery, discounts, returns, publication, cost/margin, reports, invoices).
