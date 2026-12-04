# Home page: "Follow the money from one bracelet" (the ledger section)

Rebuilt to the supplied mockup. No schema, query or dependency change.

## What it is now

- Section on the site's white ground, centred header:
  red eyebrow with a rule either side ("The journey of every shilling"), the title, and
  "One bracelet. Three meaningful contributions. A lasting impact."
- Left: a USD | KES pill, the price in large type, a red slider with the range under it.
- Right: one rounded card with three rows — **Artisan** (person mark), **Platform** (the
  Mkenya Asili "M" struck in beads) and **Community** (group of people). Each row has a
  percentage pill and the amount.
- Under both: a rounded strip with the four recorded totals, each with its own icon
  (people, location pin, bag, rising bars) and a short line of context. Counts are
  zero-padded as in the mockup (`05`), and the value shows whole dollars when it is whole
  (`$187`), cents only when there are some.
- "See the full impact ledger" link kept under the strip.

## Where the numbers come from (nothing is typed in)

- Slider range: `getPriceRange()` (in-stock prices), as before.
- Split: `LEDGER_SPLIT` in `src/lib/money.ts` — the same constant checkout writes ledger
  entries with. The percentage pills are read from it, so changing the split changes them.
- Totals: `getImpactSummary()` (`artisansSupported`, `communitiesSupported`,
  `braceletsSold`, `grandTotal`).
- The small caption under the slider (range from stock, split applied at checkout) was kept
  because it is the honest explanation of where the figures come from.

## Copy changed to match the mockup

Row notes are now "Fair remuneration for the maker.", "Technology, materials & operations."
and "A contribution towards community initiatives." (the longer wording is still on `/impact`).

## Phones and large text

Tested 280–1024px at 100%, 150% and 200% text: no horizontal overflow. The stat strip is
two across (one across under 340px); if text is enlarged so far that a share row cannot hold
its three parts, the percentage and amount drop to their own line.

## Files

New: `src/components/home/LedgerGlyphs.tsx` (the six solid marks), `src/components/home/LedgerStrip.tsx`.
Edited: `src/components/home/SplitCalculator.tsx`, `src/app/(site)/page.tsx` (the `#impact`
section only, plus two now-unused imports removed), `src/app/globals.css` (the `.ledger-range`
slider styles, appended at the end).
