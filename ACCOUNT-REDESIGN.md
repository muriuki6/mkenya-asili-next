# v13 — account pages, footer, shop (UI only)

No database, schema, migration, route, API, auth, checkout or payment code was changed.
Everything below is presentation, plus read-only queries.

## What changed
- **Account** (`/account`, `/orders`, `/wishlist`, `/notifications`; Settings was done in v12): pill tabs, the passport card (patterned ring in the colours of the bracelets the person owns, tier bar, curved photo panel from `lg`), stat cards, passport-completion banner, bracelets, recent orders, journey. Orders are cards with thumbnail, number, date, payment and order status, a progress line and *View Details*, plus search. Wishlist uses the same product card with *Add to Cart* / *Remove*. Notifications have unread dots, type icons, *Mark read*, and filter pills for the four types the system records (Orders, Rewards, Impact, System).
- **Header**: red announcement strip with a link to `/passports`, larger logo from 1440px, divider before the icons, navy text, long first names are truncated. Menus, links and badges are unchanged.
- **Footer**: logo + blurb, EXPLORE / ACCOUNT columns with red rules and a "you are here" dot, "Stay connected" icons, legal row.
- **Shop (md and up)**: breadcrumb pill, compact hero card with the bracelet in an oval and two acacia cut-outs (`public/img/hero-acacia-left.webp`, `hero-acacia-right.webp`, taken from the design reference), category chips, *Sort by*, a *Search & filters* chip that opens the existing search / community / collection form, and product cards with KSh price, *Add to Cart* and *View Details*. Phones keep the v12 layout.

## Things to know
- **Newsletter**: there is no subscribe mechanism in the project and adding one needs a table, so the footer has no subscribe form.
- **Social icons**: set any of `NEXT_PUBLIC_SOCIAL_INSTAGRAM`, `_FACEBOOK`, `_X`, `_TIKTOK`, `_YOUTUBE` (see `.env.example`). Email, phone and WhatsApp use the existing `NEXT_PUBLIC_CONTACT_*` values. Anything not set is not drawn. Rebuild after changing them.
- **Card labels** (`src/lib/queries/shop-badges.ts`, read-only), one per card, in this order: *Bestseller* = the designs with the most pieces sold on paid/fulfilled orders; *Trending* = most wishlist saves in 30 days; *Hot* = viewed by the most different visitors in 14 days (at least 2); *New* = listed in the last 45 days. A piece that earns none shows "In Stock". On a shop with little history few labels will show.
- The passport photo panel uses `/img/feat-beadwork-set.webp` and is the same for everyone.
- Sort still offers Newest / Price / Name; there is no "Most Popular" sort because that needs a new ordering query.

## v14: Terms, Privacy, Impact and the product page

UI only. No schema, query, route or action changed.

- **Artwork.** The illustrations, thumbnails and icons in `public/img/ref/` were cut from the reference screenshots (opaque, white-backed images shown with `mix-blend-multiply`). Replace any file there with a better original of the same name and the pages pick it up.
- **Terms and Privacy** (`components/legal/LegalPage.tsx`): the drawn SVG art is replaced by `terms-art.webp` / `privacy-art.webp`; titles take the red second word. All legal text is unchanged.
- **Impact** (`components/impact/InitiativeCards.tsx`, `app/(site)/impact/page.tsx`): initiatives are rows with a thumbnail, status, description, place · partner · target date, amount and a "Learn more" link to the community. The thumbnail is chosen from the kind of work (`initiativeFocus`); a kind with no mockup photo gets an icon tile. These four photos are the mockup's own illustrations: swap `thumb-*.webp` for real photographs. The hero uses `impact-hero.webp`. The stats under it are the live figures from `ImpactStats`; no mockup numbers were copied.
- **Product page** (`app/(site)/shop/[code]/page.tsx`): breadcrumb with home icon, community and collection chips, price with availability, Add to cart and Add to Wishlist side by side, maker card (initial in a circle, years/pieces/countries, quote), "What the pattern means" with five icon cards, and "One piece. One passport." with the passport feature rows. Every text is the piece's own record. The maker has no photo field, so an initial is shown instead of a portrait. The photo in "One piece. One passport." is the piece's own first photograph (its swatch when it has none), never the mockup's stock bracelets.
- **Buttons and gallery**: `AddToCartButton`, `WishlistButton` and `ProductGallery` only gained classes and icons. The gallery also now shows a photo that finished loading before the page hydrated (it could stay invisible before).

## v15: "One piece, end to end" and the Become an Artisan form

- **One piece, end to end** (`components/home/StoryScroll.tsx`, desktop home): the five full-width photo rows are now five compact cards under a string of five numbered beads in the piece's own colours (each bead jumps to its card). Photographs are small round crops (`public/img/record-*-sm.webp`, 176px shown at 56px). Long records are shortened on the card; the card links lead to the full text. Every word is still the piece's own record. The "Every Artisan We Document" link pointed to `/artisan`, which has no page; it is now "Meet the communities" (`/communities`). The two "Learn More" links on the shop's artisan promo pointed to the same missing page and now go to `/become-artisan`.
- **Become an Artisan** (`app/api/artisan/application/route.ts`): the form did post, but a first application was stored as a `DRAFT` and nothing in the app ever moved it on, so it never reached review. Sending the form now stores `SUBMITTED` with the submission date (a saved draft or an application with changes requested is updated and submitted the same way). An application that is already submitted, under review or decided is left untouched, and the form is replaced by a short note instead of a form that does nothing. The status page shows a confirmation after submitting, and a note with a "Submit it now" link for any application still sitting as a draft from before. No schema change.

## v16: the six header dropdowns, phone Home sections, and "Newly Added"

No database, schema, migration, route, API, auth, checkout or payment code was changed. The `featured_slots.slot` column is plain text, so the new "NEWLY_ADDED" kind needs no database change, and `src/db/schema.ts` is not touched (the value is typed in `src/lib/featured-slots.ts`).

### Header dropdowns (desktop; the hero is untouched)
White rounded cards (`HeaderPanel`) built from the reference mockups, every figure and link from real data:
- **The Collection** (`menus/CollectionMenu.tsx`): the published collections (with their cover photograph) then the published categories, up to seven rows, "View All Products", a photograph card and the four promises. Photograph = the first design photograph the shop has, otherwise `feat-beadwork-set.webp`.
- **Communities** (`menus/CommunitiesMenu.tsx`): each community in the network with a round photograph, county, and the number of its pieces on sale now; communities that have not joined yet are named in one line without a link.
- **Impact** (`menus/ImpactMenu.tsx`): artisans, communities, distinct counties and pieces sold (live), the bead-strand split of every sale, and links to the ledger, the Circle and the Journal. The mockup's "5K+/200+/50+/100%" numbers are not used.
- **Search** (`SearchPanel.tsx`): rounded field under the header, "Search Suggestions" on the left (live suggestions as you type; collections and categories before), "Popular Products" on the right with Add to Cart. **The "Start here" group with "Look up a passport" is removed.** Popular Products are the pieces whose design is a bestseller or trending on the shop's records; if there are none the heading honestly says "New Arrivals". Phones keep the full-screen search.
- **Notifications** (`NotificationBell.tsx`): pink header with "Mark all as read", an icon and date/time per notice, red/grey dot for unread/read.
- **Account** (`menus/AccountMenu.tsx`): avatar, name, role link, five pages with icons and the unread badge, Sign Out.
Artwork (`public/img/ref/menu-*.webp`) was cut from the mockups. Data is in `src/lib/header-data.ts` (cached 5 minutes).

### Phone and tablet Home
After the landing (hero, Newly Added, categories, newest pieces) the phone now continues into every section the desktop Home has: "One piece, end to end", the problem and FAQ, the photo band, the loop, the journal band, communities map, impact, the rule, the Circle and the roadmap. The dark desktop hero and the desktop "Newest pieces" band (which would repeat the pieces already shown) stay desktop-only. Desktop is unchanged.

### Newly Added (phone and tablet Home only)
- **Where the admin manages it:** Admin > Featured content > **Newly Added**. Pick a piece (only in-stock pieces are offered) and press Promote; use the arrows to reorder, **Hide/Show** to switch one off without losing it, **Remove** to take it out. Up to 12 pieces. Every change is audited like the other featured lists.
- **What visitors see:** a "Newly Added" row directly under the hero on phones and tablets only: small square photographs (the colourway when a piece has no photograph), name and price, scrolling sideways, with "View all" to the shop sorted by newest. A piece that sells drops out by itself; with nothing selected the row is not drawn at all, and the pieces below skip any piece already in the row.
- Code: `lib/featured-slots.ts`, `lib/admin/featured.ts` (slot definition), `lib/queries/shop.ts` (`getNewlyAddedItems`), `components/home/NewlyAddedRow.tsx`, `components/home/MobileLanding.tsx`.

## v17: Your Cart and Order Details

Restyled to the two mockups on the site's white background. Layout and wording only: the cart still reads the same cookie cart, `removeFromCart` and `/checkout` are unchanged, and the order page keeps its sign-in check, its "this order belongs to you" query and the live `PaymentPanel`. No schema, route or API changes.

- **Cart (`/cart`)**: one white card per piece (photo or colourway swatch, edition pill, name, "By artisan · community", price, "Authentic & Verified", "Quantity: 1 • One-off piece"), an Order Summary card with a red total, a red **Proceed to Checkout** pill, the secure-checkout note, and a "Where this goes" fold-out showing the 60/30/10 split.
- **Order button on every device**: each piece has an outlined **Order** button next to Remove, and on phones and tablets the sticky bottom bar now reads **Order** (it used to read "Checkout"). All of them go to `/checkout`, which still takes the whole cart.
- **No quantity stepper**: every piece is one-off, so the mockup's +/- would have nothing to change. It shows "Quantity: 1 • One-off piece" instead.
- **Prices**: KSh first (as on the shop cards) with USD underneath, and the summary says "KSh is indicative". Shipping reads "Calculated at checkout" because it genuinely is.
- **Order Details (`/account/orders/[id]`)**: four-step progress (Order Placed, Payment Confirmed, Processing, Fulfilled; a cancelled order shows two), item card, Order Progress, Items, and an Order Summary built from the order's own amounts. Tax and Discount lines appear only when they are above zero. It is labelled "Fulfilled" because that is the status the data has; there is no "Delivered", and no dates are made up.
- **Responsive**: item cards stack on tablets (the summary sits beside them there), go side by side from 1024px, and stay in one column on phones. Checked 320 to 1440px and at 200% text with no sideways scrolling, including the cart, both order pages and checkout.
- **Files**: `components/shop/OrderBits.tsx` (new shared pieces), `RemoveFromCartButton.tsx` (icon and text variants), `SummaryDisclosure.tsx` (the phone total row now wraps instead of overflowing at very large text), and the two pages.

## Current announcement strip (customized)

The announcement strip remains 48px high. The default message is presented in
two parts:

- "Authentic Kenyan crafts · Empowering communities · Preserving our heritage"
- "Every piece carries a digital passport"

The layout retains responsive spacing and smaller mobile typography. An admin
promotion replaces both default messages and is displayed centrally.

The 48px value in `app/globals.css` and the corresponding dimensions documented
in `components/layout/header-dims.ts` must remain consistent. Do not restore
V19's 32px fixed-height strip.
