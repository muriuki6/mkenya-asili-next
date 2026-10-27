import type { Metadata } from "next";
import { db } from "@/db/client";
import { communities as communitiesTable } from "@/db/schema";
import { getShopListing, getAllCollections, type ShopSort } from "@/lib/queries/shop";
import { ProductCard } from "@/components/shop/ProductCard";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import { publishedCategoryNames } from "@/lib/queries/collections";
import { ShopFilterBar } from "@/components/shop/ShopFilterBar";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { Container } from "@/components/ui/Container";
import { CtaLink } from "@/components/ui/Button";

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
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);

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
  const primaryImages = await getPrimaryImagesBySlug(items.map((it) => it.designSlug));

  return (
    <>
      <section className="relative isolate overflow-hidden bg-ink text-bone">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/feat-beadwork-set.webp"
          alt="Hand-beaded earrings, a collar necklace, bracelets and a handbag against the Kenyan savanna"
          fetchPriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1a0a0c]/95 via-[#2a0e12]/80 to-[#2a0e12]/45 md:bg-gradient-to-r md:from-[#1a0a0c]/95 md:via-[#2a0e12]/70 md:to-[#2a0e12]/10" />
        <Container className="grid min-h-[380px] items-end gap-10 pb-12 pt-28 sm:min-h-[500px] sm:pt-32 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:pb-16">
          <div className="max-w-2xl">
            <p className="eyebrow-inv flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-brand/70" />
              One of a kind · Made in Kenya
            </p>
            <h1 className="mt-6 max-w-2xl font-display text-[clamp(2.6rem,1.8rem+4vw,5rem)] leading-[0.98] text-bone">
              The <em className="italic text-brand-tint">Collection</em>
            </h1>
            <p className="mt-5 max-w-xl text-[1.05rem] leading-relaxed text-bone/75 sm:text-lg">
              Each bracelet is made once, carries a digital passport, and names the maker and community behind it.
              Choose a piece to see its story and price.
            </p>
            <a href="#pieces" className="mt-8 inline-flex min-h-12 items-center gap-3 border-b border-brand/70 pb-2 font-mono text-label uppercase tracking-wider text-bone transition-colors hover:text-brand-tint">
              Shop available pieces <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="w-fit border-l border-bone/45 pl-5 lg:mb-1">
            <p className="font-display text-4xl tabular-nums text-bone">{String(totalCount).padStart(2, "0")}</p>
            <p className="mt-1 font-mono text-label uppercase tracking-wider text-bone/70">Available now</p>
            <p className="mt-4 font-mono text-label uppercase tracking-wider text-brand-tint">
              {collections.length} {collections.length === 1 ? "collection" : "collections"}
            </p>
          </div>
        </Container>
      </section>

      <section id="pieces" className="scroll-mt-24">
      <Container className="pb-20 pt-8 sm:pt-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Shop the collection</p>
            <h2 className="mt-2 font-display text-title-sm text-ink">Find the piece that speaks to you.</h2>
          </div>
          <p className="font-mono text-label uppercase tracking-wider text-stone">
            {totalCount} {totalCount === 1 ? "piece" : "pieces"} · One-off work
          </p>
        </div>
        <ShopFilterBar
          communities={communities}
          collections={collections}
          categories={categories}
          current={{
            search: searchParams.q,
            community: searchParams.community,
            collection: searchParams.collection,
            category: searchParams.category,
            sort
          }}
        />

        <div className="mt-4">
          {items.length === 0 ? (
            <EmptyState
              title="Nothing matches those filters"
              body="Try clearing the search, or choose a different community or collection."
              action={<CtaLink href="/shop">Clear all filters</CtaLink>}
            />
          ) : (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 sm:gap-y-12 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((item) => (
                <ProductCard key={item.code} item={item} image={primaryImages.get(item.designSlug) ?? null} />
              ))}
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
            sort
          }}
        />
      </Container>
      </section>
    </>
  );
}
