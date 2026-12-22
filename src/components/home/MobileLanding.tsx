import Link from "next/link";
import clsx from "clsx";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { designs as designsTable, wishlists as wishlistsTable } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getShopListing, getNewlyAddedItems } from "@/lib/queries/shop";
import { publishedCategoryNames } from "@/lib/queries/collections";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import { LandingCard } from "@/components/home/LandingCard";
import { NewlyAddedRow } from "@/components/home/NewlyAddedRow";
import HeroTap, { type FeaturedBraceletData } from "@/components/home/HeroTap";
import { rethrowIfDynamic } from "@/lib/dynamic";

/** How many pieces the landing page shows before pointing at the full collection. */
const SHOWN = 8;

/**
 * The landing page for phones and tablets (below `lg`). From `lg` up the
 * homepage is the desktop one and this is not shown.
 *
 * It opens on the featured piece itself: the live bracelet on a white page, to
 * turn with a thumb, with its Tap button opening that piece's real passport
 * (the same object and passport as the desktop hero). If there is no featured
 * piece yet, it falls back to the compact portrait hero. Then the shop's real
 * categories as a row of chips, and the newest
 * pieces in two columns (three on a tablet). Every piece, category and price is
 * read from the shop's own queries; the page writes none of them by hand.
 */
export async function MobileLanding({ featured = null }: { featured?: FeaturedBraceletData | null }) {
  // "Newly Added" is the administrator's own selection. It is optional: if it
  // cannot be read the rest of the landing page still renders.
  let newlyAdded: Awaited<ReturnType<typeof getNewlyAddedItems>> = [];
  try {
    newlyAdded = await getNewlyAddedItems();
  } catch (error) {
    rethrowIfDynamic(error);
    console.error("[landing] The Newly Added selection could not be loaded; omitting that row.", error);
  }
  const inRow = new Set(newlyAdded.map((it) => it.code));

  // The grid below shows the newest pieces, minus any already in the row above,
  // so one piece is never shown twice in a short scroll.
  const [{ items }, categories] = await Promise.all([
    getShopListing({ sort: "newest", page: 1, pageSize: SHOWN + inRow.size }),
    publishedCategoryNames()
  ]);
  const shown = items.filter((it) => !inRow.has(it.code)).slice(0, SHOWN);
  const primaryImages = await getPrimaryImagesBySlug([...shown, ...newlyAdded].map((it) => it.designSlug));

  // What the heart on each card needs; optional, so the cards simply omit it if it can't be read.
  const designIds = new Map<string, string>();
  const saved = new Set<string>();
  try {
    const slugs = Array.from(new Set(shown.map((it) => it.designSlug)));
    if (slugs.length > 0) {
      const rows = await db
        .select({ id: designsTable.id, slug: designsTable.slug })
        .from(designsTable)
        .where(inArray(designsTable.slug, slugs));
      rows.forEach((r) => designIds.set(r.slug, r.id));
      const user = await getCurrentUser();
      if (user && rows.length > 0) {
        const mine = await db
          .select({ designId: wishlistsTable.designId })
          .from(wishlistsTable)
          .where(and(eq(wishlistsTable.userId, user.id), inArray(wishlistsTable.designId, rows.map((r) => r.id))));
        mine.forEach((m) => saved.add(m.designId));
      }
    }
  } catch (error) {
    rethrowIfDynamic(error);
    console.error("[landing] Wishlist state could not be loaded; cards render without the heart.", error);
  }

  const chip = "inline-flex min-h-[40px] items-center whitespace-nowrap rounded-full border px-4 text-[14px] font-medium transition-colors duration-200";

  return (
    <div className="bg-white lg:hidden">
      {/* Hero: the featured piece, live. */}
      {featured ? (
        <section
          aria-labelledby="landing-title"
          className="grain on-dark relative isolate overflow-hidden bg-ink"
        >
          <div aria-hidden="true" className="light-pool -z-10" />
          <div aria-hidden="true" className="room-vignette -z-10" />
          <div className="mx-auto max-w-[34rem] px-4 pb-7 pt-4 text-center md:max-w-[40rem] md:px-8 md:pt-8">
            <HeroTap featured={featured} large />
            <h1
              id="landing-title"
              className="mt-5 font-display text-[clamp(1.9rem,9vw,2.6rem)] font-semibold leading-[1.05] text-bone md:text-[2.8rem]"
            >
              Carry the culture. <em className="font-medium italic text-brand-tint">Discover the story.</em>
            </h1>
            <p className="mx-auto mt-3 max-w-[24rem] text-[15px] leading-snug text-bone/70">
              Rooted in Kenya. Created by communities. Carried by the world.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                href="/shop"
                className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-brand px-4 text-[15px] font-semibold text-white shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] transition-colors hover:bg-brand-deep"
              >
                The Collection
              </Link>
              <Link
                href={`/bracelet/${featured.code}`}
                className="inline-flex min-h-[50px] items-center justify-center rounded-full border-[1.5px] border-bone/70 px-4 text-[15px] font-semibold text-bone transition-colors hover:border-brand-tint hover:text-brand-tint"
              >
                Open a passport
              </Link>
            </div>
          </div>
        </section>
      ) : (
      <section aria-labelledby="landing-title" className="relative isolate overflow-hidden">
        <div className="relative mx-auto min-h-[19rem] max-w-[64rem] sm:min-h-[22rem] md:min-h-[26rem]">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 w-[52%] md:w-[48%]">
            <span className="absolute inset-y-2 left-0 right-6 rounded-l-[11rem] border-l-[3px] border-brand md:right-10" />
            <div className="absolute inset-y-5 left-3 right-0 overflow-hidden rounded-l-[10rem] md:left-5 md:right-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/img/hero-sunset-woman.webp"
                alt=""
                fetchPriority="high"
                className="absolute inset-0 h-full w-full object-cover object-[90%_30%]"
              />
              <div className="absolute inset-y-0 left-0 w-[40%] bg-gradient-to-r from-white/70 to-transparent" />
            </div>
          </div>

          <div className="relative z-10 max-w-[56%] px-4 pb-8 pt-8 md:max-w-[52%] md:px-8 md:pt-14">
            <h1 id="landing-title" className="[overflow-wrap:anywhere] text-[clamp(1.5rem,7.4vw,2.1rem)] font-semibold leading-[1.06] text-ink md:text-[clamp(2.1rem,4.6vw,3.1rem)]">
              Authentic Kenyan Crafts, <span className="text-brand">Timeless Beauty</span>
            </h1>
            <p className="mt-3 text-[14px] leading-snug text-ink/80 md:mt-5 md:max-w-[22rem] md:text-[1.0625rem]">
              Discover exquisite handmade pieces that celebrate Kenya&rsquo;s rich culture.
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex min-h-[44px] w-max max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full bg-brand px-5 text-[14px] font-medium text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] transition-colors hover:bg-brand-deep md:mt-7 md:min-h-[50px] md:px-7 md:text-[1rem]"
            >
              <span className="min-w-0 leading-tight">Explore Collection</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>
      )}

      <div className={clsx("mx-auto max-w-[64rem] px-4 pb-10 md:px-8", featured && "pt-5")}>
        {/* Newly Added: the administrator's selection, first thing under the hero. */}
        <NewlyAddedRow items={newlyAdded} images={primaryImages} />

        {/* Categories: the shop's real ones, one row that scrolls sideways. */}
        {categories.length > 0 && (
          <nav aria-label="Shop by category" className={clsx("-mx-4 md:-mx-8", newlyAdded.length > 0 && "mt-5")}>
            <ul className="relative flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:px-8 [&::-webkit-scrollbar]:hidden">
              <li className="flex-none snap-start">
                <Link href="/shop" aria-current="true" className={clsx(chip, "border-brand bg-brand text-bone shadow-[0_10px_20px_-12px_rgb(var(--brand-deep-rgb)/0.8)]")}>
                  All
                </Link>
              </li>
              {categories.map((name) => (
                <li key={name} className="flex-none snap-start">
                  <Link href={`/shop?category=${encodeURIComponent(name)}#pieces`} className={clsx(chip, "border-ink/15 bg-white text-ink hover:border-brand hover:text-brand")}>
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {shown.length > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
            {shown.map((item, i) => (
              <LandingCard
                key={item.code}
                item={item}
                image={primaryImages.get(item.designSlug) ?? null}
                designId={designIds.get(item.designSlug)}
                inWishlist={saved.has(designIds.get(item.designSlug) ?? "")}
                priority={i < 2}
              />
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-[14px] bg-white p-5 text-center text-[15px] text-stone ring-1 ring-ink/10">
            New pieces are on their way. Browse the full collection while you wait.
          </p>
        )}

        <div className="mt-6 flex justify-center">
          <Link
            href="/shop"
            className="inline-flex min-h-[46px] max-w-full items-center gap-2 rounded-full border-2 border-brand bg-white px-6 text-[14px] font-medium text-brand-deep transition-colors hover:bg-brand-tint/40"
          >
            <span className="min-w-0 leading-tight">View all pieces</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
