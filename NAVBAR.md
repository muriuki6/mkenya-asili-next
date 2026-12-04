# Navigation bar redesign

No schema, migration or dependency change. Nothing was added to `package.json`.

## What the header is now

The same header as before (announcement strip, then the bar: logo, links, search / account /
cart), with two things changed: how the menus open, and how it behaves on phones.

The strip is 32px and scrolls away with the page; the bar (64px below `lg`, 76px from `lg`)
sticks to the top. Both heights are CSS variables on `html` in `globals.css` (`--strip-h`,
`--bar-h`); the home hero, `#anchor` scroll offsets and the dropdowns all read them.

### Menus: small cards instead of a full-width panel

*The Collection*, *Communities*, *Impact* and the account control used to open a band as wide
as the window that covered the top of the page. They now open a small card (about 22rem wide)
that hangs under its own label with a little pointer toward it. Nothing behind it is dimmed
or covered; the rest of the page stays visible and clickable.

- The card measures itself and slides sideways just enough to stay 12px inside the window;
  the pointer keeps aiming at the label. Its height is capped to the window and it scrolls
  inside itself if it ever has to.
- A transparent strip above the card belongs to it, so the pointer can travel from the label
  to the card without the menu closing on the way. Open and close delays are 110ms / 150ms.
- A label is a real link; the chevron beside it is the button. Hover opens (mouse only),
  Enter/Space/ArrowDown opens, Esc closes and returns focus, Left/Right move between
  top-level items.
- Touch (tablet, `hover: none`): the first tap on a label opens its card, the second tap (or
  the card's own link) goes to the section. Tapping outside closes it.
- The Collection card: three ways in; the published collections as small picture cards; the
  categories as pills; and the three newest pieces, each with a 56px picture.
  - A collection card uses the same cover photograph as its own card on `/collections`: the one
    chosen in Admin > Collections, otherwise the first photographed design inside it (the
    lookup is `listPublishedCollections`, so the two can never differ). With no photograph it is
    the site's flat "no photo yet" panel.
  - A piece shows its design's primary photograph (Admin > Pieces > Photos), the same one its
    shop card shows, through the shared `ProductImage` component. With none, the same flat panel.
  - Nothing is drawn and no stock photo stands in for a piece or a collection.

### Phones: one layout, whatever the phone

Things that used to differ from phone to phone, and what was done about each:

- The header is a plain `sticky top-0` block. It no longer hides on scroll and no longer
  depends on the strip's height, so it cannot be left half off-screen.
- Below `lg` the bar is solid, never see-through or blurred. On the home page it is transparent
  over the hero but has a soft dark gradient behind it so the logo and icons read on any crop.
- The logo, bar padding and icon buttons are sized in px from the screen width
  (`clamp()`), not in `rem`. A phone's "larger text" setting makes the words bigger but cannot
  crowd the logo out of the bar. The wordmark truncates instead of pushing buttons off the edge.
- The search icon hides below 340px (the drawer has a search field).
- The announcement strip is a fixed 32px, one line, and truncates with an ellipsis.
- No `100dvh`/`100vh` heights (they differ between browsers while the address bar moves).
- `color-scheme: light` is declared (the `viewport` export in `src/app/(site)/layout.tsx`, which was
  already there), so a phone's "force dark mode for
  web pages" does not recolour the page.
- `html` and `body` both have `overflow-x: clip`, so a single wide element can never make the
  browser widen the layout (which pushes the right edge of the header off the screen).
- Two page-level overflow bugs found while testing at large text sizes were fixed on the home
  page (`min-w-0` on a flex label, `grid-cols-1` on a grid).
- Drawer: one scroll area. Only the Join / Sign in buttons stay pinned; the account block and
  legal links scroll with the menu, so a short or sideways phone still shows the menu itself.

### Other

- **Drawer:** accordion groups, a search field, a Home row, and an account block that depends
  on the role. Focus is trapped, Esc closes and focus returns to the menu button, page scroll
  is locked while it is open.
- **Home page:** `MainFrame` pulls the hero up under the bar on `/` only. The hero's `min-h`
  is `calc(100svh - var(--strip-h))` (one line in `src/app/(site)/page.tsx`).

## Search

- `GET /api/search/suggest?q=` returns only `{label, meta, href}` for things the public can
  already see: live designs, ACTIVE communities, PUBLISHED collections and journal entries.
  It is `no-store`, ignores queries under 2 characters, caps queries at 80, and any error
  degrades to an empty result.
- Piece results link to `/shop/{code}` of the first IN_STOCK piece of that design, otherwise
  to `/shop?q=name`. Makers appear on `/search` only while they have a live design and link to
  `/shop?q=name` (there is no maker page).
- `%`, `_` and `\` typed by a visitor are matched literally (`LIKE … ESCAPE '\'`).
- `/search` is a real page now: noindex, `role="search"` form, 16px input, "No results" text.

## Roles (presentation only; server checks are unchanged)

signed out: Sign in / Join. customer: `/account`, Orders, Wishlist, Notifications, Settings.
artisan: adds `/artisan/dashboard`. admin: adds `/admin` ("Admin console").

## Files

Edited: `src/app/(site)/layout.tsx` (the strip is now drawn by the header, so the separate
`<AnnouncementBar />` line is gone), `src/app/(site)/page.tsx` (hero height, two overflow fixes),
`src/app/(site)/search/page.tsx`, `src/app/globals.css`,
`src/components/layout/{AnnouncementBar,HeaderBar,HeaderLogo,HeaderPanel,MainFrame,MobileMenu,NavLinkItem,NotificationBell,SiteHeader,bead-control,header-dims}.ts(x)`,
`src/components/layout/menus/{AccountMenu,CollectionMenu,CommunitiesMenu,ImpactMenu,parts}.tsx`, `src/components/ui/Icon.tsx`,
`src/lib/header-data.ts`, `src/lib/queries/search.ts`.

New: `src/app/api/search/suggest/route.ts`, `src/components/layout/{SearchPanel.tsx,scroll-lock.ts}`,
`src/lib/{search-query.ts,search-sql.ts}`, `tests/search-query.test.ts`.

## Left as it was, on purpose

- The logo/seal artwork.
- Other pages that use `lg:top-28` for their own sticky elements. The bar is now 76px, so
  those sit about 36px lower than strictly needed.
- No About, Artisans or Best-sellers links: there is no page or data behind them.
- Lucide is not installed; the existing inline `Icon` set was extended instead.
