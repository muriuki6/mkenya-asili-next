# Home page: "The problem" + FAQ, and "The loop"

Both rebuilt to the supplied mockups, in the same cream-and-crimson look as the ledger section
(see `LEDGER.md`). No schema, query or dependency change.

## The problem + FAQ (`#why`)
- Eyebrow with a rule each side, larger title, lede.
- "The usual way" card (struck-through words) and "The Mkenya Asili way": six steps with line
  icons (Story, Person, Culture, Product, Connection, Checkout) joined by arrows. The mockup merged
  the last two; the six real steps are kept.
- "Explore the Journey" pill -> `#journey` (the loop section below).
- FAQ: heading "Frequently asked questions", six numbered cards (01-06; the mockup repeats 05),
  + / - toggle, open card shows its answer and "Answered by the passport's <section> section.".
  Same behaviour as before: one open at a time, click again to close, buttons are real
  `aria-expanded` buttons, Enter/Space work.

## The loop (`#journey`)
- Cream section (was solid crimson). Same title and closing line as before; the lede counts the
  steps from the list ("Seven steps, ...").
- Right: the steps as cards on a gold line, each with its own mark. NFC, Digital Story, Digital
  Passport and Marketplace were folded into one step, **Mkenya Asili** ("Technology, materials &
  operations that connect artisans to the world."), leaving seven: Community, Artisan, Craft,
  Community Station, Mkenya Asili, Customer, Community Impact. The list is `JOURNEY` in
  `src/app/(site)/page.tsx`; add or remove an entry (and its mark in `JourneyTimeline.tsx`) to
  change it. Crimson is the
  default, gold marks Artisan and Mkenya Asili (the "M"), green marks Community Impact. These two
  accents are local to this timeline; the site palette is unchanged.
- The scroll-progress line is kept (gold). The chevron appears only on the three cards that go
  somewhere: Community -> /communities, Mkenya Asili -> /shop, Community Impact -> /impact.
- Left: "Explore the Journey" pill -> /shop, and an arch-framed photo (`craft-bracelet`, a woman
  stringing beads, from the site's own photo registry).

## Phones and large text
Tested 280-1440px at 100/150/200% text: no horizontal overflow. Marks and cards are sized in px so
enlarged text cannot squeeze them out of the row.

## Files
New: `src/components/home/JourneyGlyphs.tsx`, `src/components/home/PillCta.tsx`.
Edited: `src/components/home/WhyAccordion.tsx`, `src/components/home/JourneyTimeline.tsx`,
`src/app/(site)/page.tsx` (the `#why` and `#journey` sections, a `WAY` list, imports).
