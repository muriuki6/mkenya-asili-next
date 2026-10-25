# Bracelet story pages

Tapping a bracelet opens `https://<domain>/nfc/CODE`, which redirects (307) to
`/story/CODE`. The story site has seven pages per bracelet: Home, Artisan,
Culture, Impact, Rewards, Map, Share, plus two documents reached from the home
page: `/story/CODE/passport` and `/story/CODE/certificate`. The older addresses
`/bracelet/CODE` and `/bracelet/CODE/certificate` redirect to them. Content
differs per bracelet because it is read from that bracelet's own records.

## Passport and certificate

Both are drawn by one pair of components (`PassportCard`, `CertificateCard`) from
one data shape (`src/lib/passport-doc.ts`), so the public pages and the admin
preview cannot drift apart.

- **Passport**: written when the owner activates. Stories unlocked come from the
  `story_unlocks` records; "Artisan Video" unlocks only when the piece is
  activated and a video has been added. Rewards show Earned / Pending only to the
  signed-in owner, from their real reward events.
- **Certificate**: issued once the piece has an owner. "Save PDF" opens the
  browser's print dialog (choose Save as PDF; only the certificate prints, on one
  A4 page). "Share Certificate" uses the phone's share sheet, or copies the link.
- Wording differs from the prototype in a few places, on purpose: the stamp says
  "Registered with Mkenya Asili" (not "Verified Authentic"), the header says
  "Made in Kenya" (not "Republic of Kenya"), the signature captions say
  "Artisan" / "Issued by", and the printed address is this site's own story link.

## Editing a passport (admin)

Admin → Pieces → "New passport" or "Edit passport". One form in the order the
passport reads (Passport, Bracelet details, Stories & rewards, Shop details), with
a live preview beside it (Passport and Certificate tabs). Choosing a design fills
in its artisan and community. "Created" is the day the piece was made. "Origin"
comes from the artisan's own record and "Activated" is written by the owner's tap,
so neither is typed here. After saving you stay on the editor.

## Impact page

Every figure is drawn from the records: the four tiles, the split of each sale
(60 / 30 / 10), the amounts from the owner's own piece, and every initiative
(this bracelet's community first). "How We're Making a Difference" shows each
initiative's share of the funding allocated to all of them; there is no progress
percentage because none is recorded. The prototype's invented figures (47
artisans, 127 children, 78% progress and so on) are not used.

The Community Station card keeps the prototype's description. Its footer line
about pilots in particular counties was left out because nothing in the records
supports it; add it back in `impact/page.tsx` once it is true.

## What the pages do and do not claim

- A tag URL alone is not proof of authenticity, and the pages say so. The status
  line reads "Registered · Activated", "Awaiting first tap" or "Available".
  Apart from the certificate's own title, nothing says "Authentic" or "Verified".
- Nobody's name, address or contact details appear on these pages. Visitors who
  are not the owner see journey steps without cities (the maker's "Made in"
  step stays). The signed-in owner sees the places on their own bracelet.
- The map shows city-level totals only. A city with one bracelet is shown as
  "1 bracelet"; tighten this in `src/app/story/[code]/map/page.tsx` if you
  would rather hide small counts.

## Where each page gets its content

| Page | Source |
| --- | --- |
| Home | bracelet, design, design photos, artisan, admin story text |
| Artisan | artisan record (years active, pieces made, countries, origin), admin photo/video/quote/story/techniques |
| Culture | admin text, falling back to the design's culture fields |
| Impact | real 60/30/10 split, ledger totals, community initiatives |
| Rewards | the signed-in customer's real points, tier and earned events |
| Map | real journey locations, aggregated by city |
| Share | share links; owners earn the share reward once |

Anything blank falls back to the stored records; nothing is invented.

## Editing a bracelet's story (admin)

Admin → Stories → pick a bracelet → "Edit page". Text formats:

- **Techniques**: one per line.
- **Colour meanings**: one per line, written `Red: what it means`.
- **Traditional context**: topics separated by a blank line.
- **Artisan photo**: an `https://` link or a path starting `/img/`. The photo
  belongs to the maker, so a piece with no photo of its own uses the one set on
  another piece by the same artisan.
- **Videos**: https only; YouTube, Vimeo, or a direct `.mp4` / `.webm` file.

"Remove all custom text and go back to the stored records" clears one bracelet.

## Database change: migration 0012

`0012_brave_sumo.sql` adds one nullable column, `story_content.artisan_photo_url`.
It is additive; existing rows are untouched. To undo it see
`src/db/migrations/0012_ROLLBACK.md` (roll the code back first).

```
npm run db:migrate
```

## Sample content (optional)

```
npm run story:sample
```

Fills **MB001 only**, and only fields that are blank, with the sample photos and
copy taken from the Figma prototype. It is safe to run twice. These are
placeholders: replace them with the real artisan's photos and words before
launch. The images are in `public/img/story/`.

## Not tested

- Video playback. The page was checked to produce the right player (a video tag
  for .mp4/.webm, a youtube-nocookie or Vimeo frame for those links) and the
  "Video coming soon" state, but the sandbox has no internet, so an actual video
  was never played.
- The Instagram and TikTok tiles copy the caption and link and open the site;
  they do not post for the user.
- The share link uses the `SITE_URL` environment variable.
