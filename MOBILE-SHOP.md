# Phone version of the Shop ("The Collection")

Phones only: everything here is under the `md` breakpoint (below 768px). From 768px up the page is
the one from v10, unchanged. The mobile navbar, menu, cart and every API, query result, payment path
and product record are untouched.

## What a phone gets

- A compact hero: text over the bracelet photograph, which fades in from the right. No pattern, no arc.
- One row of category chips (All + the real published categories) that scrolls sideways. They are
  the same links as the desktop strip and keep search, community, collection and sort.
- Search plus one filter button. The button opens the same community / collection / category / sort
  fields (the form is still a plain GET form) and shows how many are applied.
- "Newly added" (the six newest pieces) and "Featured" (pieces from collections marked featured
  and published) as sideways shelves. They only show on the plain listing, not while searching,
  filtering or on page 2, and "Featured" only appears when there is something featured to show.
- Exactly two cards per row (tested at 320, 375, 390, 430 and 600px). Each card: photo (4:5), stock
  badge, wishlist heart, name, maker, community with a pin, USD and KES, a compact Add button and a
  details button. Below 430px the button reads "Add" (the full name is still announced to screen readers).
- The "Support Kenyan Artisans" tile becomes a slim banner across both columns after the first two rows.

## Files

- `src/app/(site)/shop/page.tsx`, `src/components/shop/{ShopProductCard,ShopAddToCart,CategoryStrip,ShopFilterBar}.tsx`: phone classes added, desktop classes kept behind `md:`.
- New: `src/components/shop/MobileShelves.tsx`, `src/lib/queries/shop-shelves.ts` (read-only; reuses the shop's own listing query).

## Checked

Production build, `tsc`, lint, tests 561/562 (the same one old failure). At 320-600px wide and
100/150/200% text there is no horizontal page overflow on /shop, page 2, a category, a search with
results and a search with none. Journey run at 390px: add to cart, filter + sort, category chip, search,
open a piece. At 1440px the phone hero, shelves and chips are not shown.
