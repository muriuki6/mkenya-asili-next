# v12 — phone/tablet landing, bottom tab bar, white navbar, and the new pages

## White navbar
`globals.css`: the white-ground token override now also covers the header and the mobile menu
(`.site-backdrop ~ .sticky`, `.site-backdrop ~ .fixed.inset-0`). Viewport `themeColor` is white.
On the **desktop** home page the navbar is still the transparent bar over the dark hero.
Below `lg` the home page is the light landing page, so `HeaderBar.tsx` only uses the transparent
overlay from `lg` up (a `matchMedia` flag) and `MainFrame.tsx` only pulls the page up under the bar
from `lg` up. Those two are the only edits to header-area files.

## Landing page on phone and tablet (`/`, below 1024px)
- `components/home/MobileLanding.tsx` (server): compact hero (portrait right, one red arc, headline,
  lede, "Explore Collection →"), the shop's real categories as scrolling chips ("All" active), the
  newest 8 pieces in 2 columns (3 on a tablet), then "View all pieces".
- `LandingCard.tsx`: photo, In Stock pill, heart (real wishlist action), serif name, "Made by", community,
  USD in red with KES beside it, **Add to Cart** and **Order**.
- `LandingCartButtons.tsx`: both use the shop's cart (`addToCart`). Order = add, then go to `/cart`.
- `app/(site)/page.tsx`: renders `<MobileLanding />` (`lg:hidden`) and wraps the unchanged desktop
  homepage in `max-lg:hidden`. Nothing on the desktop page changed.

## Bottom tab bar (below 1024px, site-wide)
`components/layout/MobileTabBar.tsx`, mounted in `app/(site)/layout.tsx`: Home, Collections, Wishlist,
Notifications (real unread count), Account. Red active state with an underline. Not shown on product,
cart and checkout pages, which already have their own fixed bottom bar. `UnsavedBar` sits above it.

## Asili Circle (`/circle`) and home teaser
Hero with the existing portrait; "What membership is, exactly" card with icons and Join Now; four tiers
with the real thresholds, a "Yours" marker and progress to the next tier; three ways to earn as cards.
The homepage teaser rows and route map were restyled as white cards (same words, same places).
No points, join or auth logic changed.

## Account Settings (`/account/settings`)
Nav card (Profile / Preferences / Privacy / Security), pink icon badges, dashed photo drop zone, pill buttons,
checkbox rows, password eye toggles. Every field, action and message is unchanged.

## Terms, Privacy, Cookies
`components/legal/` (LegalPage, LegalSection, LegalGlyphs): compact masthead with an inline-SVG illustration,
icon tile + vertical divider rows, per-item icons in "What we collect". Every word of legal text is unchanged.
The Cookies page shares the frame, so it matches.

## Impact and Shop hero
Impact initiatives are white cards with the real initiative records and a link to the community.
The Shop desktop hero follows the new mockup. Spacing on all of these pages was tightened.
