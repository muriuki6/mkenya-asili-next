# White ground, and the pages rebuilt to the six + four mock-ups

No schema, query or dependency change. The navbar and footer files are untouched.

## White background

- `globals.css` (appended block): the page ground is white, and the two paper tokens
  (`--ivory-rgb`, `--ivory-dim-rgb`) are re-pointed **inside `<main>` only**. Every `bg-bone`
  card and every photo-hero fade inside the page therefore turns white with no component edited,
  while the header and footer (outside `<main>`) keep their own colours.
- The cream glows and lattice of `SiteBackdrop` are hidden; the blush washes behind the ledger,
  problem/FAQ and loop sections on the home page were removed.
- To go back to cream, delete that one block at the end of `globals.css`.

## Become an Artisan (`/become-artisan`, `/become-artisan/status`)

Rebuilt to the mock-up. Same endpoint (`/api/artisan/application`), same field names, same
statuses. Changes inside the form: county and craft are pick-lists (`src/lib/kenya-options.ts`; an
older saved value that is not on the list is kept as an extra option), phone is required as in the
mock-up, the two long answers show a 0/500 counter and stop at 500, and **Reset Form** puts back
what was last saved. Two small fixes: the button no longer sticks on "Saving..." when the browser
rejects an incomplete form, and the page shows a message when the endpoint sends people back with
`?error=`.

## Home: "One piece, end to end"

`StoryScroll.tsx` now renders five white record rows (maker, pattern, place, passport, ledger) and
the closing bar. Every figure still comes from the featured piece's passport (artisan profile,
design record, community, story/journey counts, ledger buckets). "Read More" on the pattern photo
opens the passport. `PillCta` gained an `outline` variant.

## Communities, Shop, Collection, Impact

- `/communities`: hero, filter pills, search, white community cards (`components/communities/*`).
- `/shop`: hero, category strip, filter bar, product cards with the existing add-to-cart and
  wishlist actions (`components/shop/{ShopProductCard,ShopAddToCart,CategoryStrip,ShopGlyphs}.tsx`).
  Pagination now keeps the category filter. `ProductCard.tsx` is unchanged (home and collection
  pages still use it).
- `/collections`: new hero and the "Find the piece that speaks to you" strip.
- `/impact`: hero with the four recorded totals, "What each artisan has earned" table with the
  passport note, then the existing activity, split and initiatives sections.

## Left out because there is no real data or feature behind it

Star ratings, a grid/list toggle, "Watch Story" / "Watch Our Impact" video buttons, a price-range
filter, and an amber "Low Stock" badge (every listed piece has stock 1).

## Checked

`tsc` clean (apart from the old `tests/` errors), `next lint` clean, production build passes,
tests 561 of 562 (the one failure, "admin navigation describes the console that exists", was
failing before). No horizontal page overflow at 280-1440px wide at 100/150/200% text on `/`,
`/communities`, `/shop`, `/collections`, `/impact`, `/journal`, `/become-artisan` and its status page.
The two scrolling lists that report overflow inside their own scroll box were already on your site.
