import { parsePage } from "@/lib/pagination";
import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { communities as communitiesTable, designs as designsTable, wishlists as wishlistsTable } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getShopListing, getAllCollections, type ShopSort } from "@/lib/queries/shop";
import { ShopProductCard, ArtisanPromoTile, ArtisanPromoBanner } from "@/components/shop/ShopProductCard";
import { MobileShelves, type Shelf } from "@/components/shop/MobileShelves";
import { getFeaturedShelf } from "@/lib/queries/shop-shelves";
import { CategoryStrip } from "@/components/shop/CategoryStrip";
import { ShopDesktopHero } from "@/components/shop/ShopDesktopHero";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import { publishedCategoryNames } from "@/lib/queries/collections";
import { ShopFilterBar } from "@/components/shop/ShopFilterBar";
import { ShopToolbar } from "@/components/shop/ShopToolbar";
import { getDesignBadgeSets, badgeFor } from "@/lib/queries/shop-badges";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { Container } from "@/components/ui/Container";
import { CtaLink } from "@/components/ui/Button";
import { rethrowIfDynamic } from "@/lib/dynamic";

export const metadata: Metadata = {
  title: "The Collection",
  description:
    "One-off, NFC-registered Kenyan bracelets. Every piece names its maker, its community and where its money went."
};

const VALID_SORTS: ShopSort[] = ["newest", "price_asc", "price_desc", "name_asc"];

export default async function ShopPage({
  searchParams
}: {
  searchParams: { q?: string; community?: string; collection?: string; category?: string; sort?: string; page?: string };
}) {
  const sort = VALID_SORTS.includes(searchParams.sort as ShopSort)
    ? (searchParams.sort as ShopSort)
    : "newest";
  const page = parsePage(searchParams.page);

  const [{ items, totalPages, totalCount }, communities, collections, categories] = await Promise.all([
    getShopListing({
      search: searchParams.q,
      community: searchParams.community,
      collection: searchParams.collection,
      category: searchParams.category,
      sort,
      page
    }),
    db.select({ slug: communitiesTable.slug, name: communitiesTable.name }).from(communitiesTable),
    getAllCollections(),
    publishedCategoryNames()
  ]);

  // Phones get two shelves above the grid (the newest pieces and the featured ones),
  // but only on the plain listing: a search, filter or later page is for finding, not browsing.
  const plain = page === 1 && !searchParams.q && !searchParams.community && !searchParams.collection && !searchParams.category && sort === "newest";
  const newest = plain ? items.slice(0, 6) : [];
  const featured = plain ? await getFeaturedShelf(6, newest.map((it) => it.code)) : [];
  const shown = [...items, ...featured];
  const primaryImages = await getPrimaryImagesBySlug(shown.map((it) => it.designSlug));

  // What the heart on each card needs: the design's id, and whether the signed-in
  // visitor already has it saved. Optional: without it the cards simply omit the heart.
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
    console.error("[shop] Wishlist state could not be loaded; cards render without the heart.", error);
  }

  const badgeSets = await getDesignBadgeSets();

  const current = {
    search: searchParams.q,
    community: searchParams.community,
    collection: searchParams.collection,
    category: searchParams.category,
    sort
  };

  const entry = (item: (typeof items)[number]) => ({
    item,
    image: primaryImages.get(item.designSlug) ?? null,
    designId: designIds.get(item.designSlug),
    inWishlist: saved.has(designIds.get(item.designSlug) ?? "")
  });
  const shelves: Shelf[] = [
    { key: "new", title: "Newly added", caption: "Latest first", entries: newest.map(entry) },
    { key: "featured", title: "Featured", caption: "Curated", entries: featured.map(entry) }
  ];

  return (
    <>
      {/* PHONES: a compact hero, text over a photograph that fades in from the right. */}
      <section aria-labelledby="shop-hero-title" className="relative isolate overflow-hidden md:hidden">
        <div className="relative min-h-[19rem]">
          <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 w-[62%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/record-pattern.webp"
              alt=""
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover object-[62%_55%]"
            />
            <div className="absolute inset-y-0 left-0 w-[85%] bg-gradient-to-r from-white via-white/85 to-transparent" />
          </div>
          <div className="relative z-10 px-4 pb-8 pt-7">
            <p className="eyebrow flex items-center gap-3">
              <span aria-hidden="true" className="h-0.5 w-7 flex-none bg-brand" />
              <span className="min-w-0 [overflow-wrap:anywhere]">The Collection</span>
            </p>
            <h1 id="shop-hero-title" className="mt-4 max-w-[13.5rem] [overflow-wrap:anywhere] text-[clamp(1.75rem,1.2rem+2.6vw,2.2rem)] font-semibold leading-[1.05] text-ink">
              Authentic Kenyan Crafts, <span className="text-brand">Timeless Beauty</span>
            </h1>
            <p className="mt-3 max-w-[12.5rem] text-[0.9375rem] leading-snug text-ink/80">
              Handmade pieces that celebrate Kenya&rsquo;s culture and heritage.
            </p>
            <Link
              href="#pieces"
              className="mt-5 inline-flex min-h-[46px] max-w-full items-center gap-2 rounded-full bg-brand px-5 text-[0.9375rem] font-medium text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] transition-colors hover:bg-brand-deep"
            >
              <span className="min-w-0 leading-tight">Explore Collection</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      {/* DESKTOP (md and up): headline and actions left, bracelet in a circle right. */}
      <ShopDesktopHero />

      <section id="pieces" className="scroll-mt-24">
      <Container className="pb-14 pt-2 md:pb-20 md:pt-3">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 md:sr-only">
          <div>
            <p className="eyebrow max-md:hidden">Shop the collection</p>
            <h2 className="font-display text-[1.45rem] font-semibold leading-tight text-ink md:mt-2 md:text-title-sm">Find the piece that speaks to you.</h2>
          </div>
          <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-stone md:text-label">
            {totalCount} {totalCount === 1 ? "piece" : "pieces"} · One-off work
          </p>
        </div>
        {/* Phones: the category chips and the filter bar. */}
        <div className="md:hidden">
          <CategoryStrip categories={categories} current={current} />
          <div className="mt-3">
            <ShopFilterBar communities={communities} collections={collections} categories={categories} current={current} />
          </div>
        </div>

        {/* md and up: category chips, Sort by, and a "Search & filters" chip. */}
        <div className="max-md:hidden">
          <ShopToolbar categories={categories} communities={communities} collections={collections} current={current} />
        </div>

        <MobileShelves shelves={shelves} />

        {plain && (newest.length > 0 || featured.length > 0) && (
          <h2 className="mt-8 font-display text-[1.3rem] font-semibold leading-tight text-ink md:hidden">All pieces</h2>
        )}

        <div className="mt-4 md:mt-5">
          {items.length === 0 ? (
            <EmptyState
              title="Nothing matches those filters"
              body="Try clearing the search, or choose a different community or collection."
              action={<CtaLink href="/shop">Clear all filters</CtaLink>}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {items.map((item, i) => (
                <Fragment key={item.code}>
                {page === 1 && i === 4 && <ArtisanPromoBanner />}
                <ShopProductCard
                  item={item}
                  image={primaryImages.get(item.designSlug) ?? null}
                  designId={designIds.get(item.designSlug)}
                  inWishlist={saved.has(designIds.get(item.designSlug) ?? "")}
                  badge={badgeFor(designIds.get(item.designSlug), (item as { createdAt?: Date }).createdAt, badgeSets)}
                  priority={sort === "newest" && page === 1 && i < 4}
                />
                </Fragment>
              ))}
              {page === 1 && <ArtisanPromoTile />}
            </div>
          )}
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          basePath="/shop"
          searchParams={{
            q: searchParams.q,
            community: searchParams.community,
            collection: searchParams.collection,
            category: searchParams.category,
            sort
          }}
        />
      </Container>
      </section>
    </>
  );
}
