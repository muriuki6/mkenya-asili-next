# Journal page (`/journal`)

Rebuilt to the second supplied mockup (title + entries count, featured card, story list, crimson
banner). No schema or dependency change.

- **Left:** "Our stories" eyebrow, the title, lede, and a "N Published Entries" pill, then the
  featured card (image, FEATURED badge, title, summary, Read More, date).
- **Right:** the next three entries as cards (listing image, kind, title, two-line summary, date,
  chevron), then the "Explore More Stories" banner (links to `/communities`).
- **Below:** any further entries on the page as a two-column "More stories" grid.
- **Featured card** = the story an editor promoted (Admin > Featured), with the editor's note in
  italics under the title; if none is promoted it is the newest entry and the badge reads
  "Latest". It is not removed from the date-ordered list, it just leads it.
- **Images** come from each entry's FEATURED media row. An entry without one shows a plain blush
  tile with a book mark; no stock picture is substituted.
- **Pagination:** 10 entries per page using the site's existing Pagination (hidden while there is
  one page). The old page capped the list at 12 with no way to reach older entries.
- **Left out on purpose:** the mockup's view counts ("1.2k Views"). The platform does not record
  views, so there is nothing true to show; the date sits there instead. The Kenya map and script
  tagline from the first mockup are not included.

Files: `src/app/(site)/journal/page.tsx` (rewritten) and `src/lib/queries/content.ts`
(new `listJournalEntries`, same live-only filter, adds the listing image and paging).
