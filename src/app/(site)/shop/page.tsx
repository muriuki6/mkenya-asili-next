import type { Metadata } from "next";
import { db } from "@/db/client";
import { communities as communitiesTable } from "@/db/schema";
import { getShopListing, getAllCollections, type ShopSort } from "@/lib/queries/shop";
import { ProductCard } from "@/components/shop/ProductCard";
import { ShopFilterBar } from "@/components/shop/ShopFilterBar";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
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
  searchParams: { q?: string; community?: string; collection?: string; sort?: string; page?: string };
}) {
  const sort = VALID_SORTS.includes(searchParams.sort as ShopSort)
    ? (searchParams.sort as ShopSort)
    : "newest";
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);

  const [{ items, totalPages, totalCount }, communities, collections] = await Promise.all([
    getShopListing({
      search: searchParams.q,
      community: searchParams.community,
      collection: searchParams.collection,
      sort,
      page
    }),
    db.select({ slug: communitiesTable.slug, name: communitiesTable.name }).from(communitiesTable),
    getAllCollections()
  ]);

  return (
    <>
      <PageHeader
        eyebrow="The Collection"
        title="Every piece is made once."
        lede="A one-off bracelet, registered to an NFC tag, naming the person who made it and the community it came from. When the piece is gone, the passport remains."
        meta={
          <>
            {totalCount} {totalCount === 1 ? "piece" : "pieces"} available
            {collections.length > 0 && <> · {collections.length} collections</>}
          </>
        }
      />

      <Container className="section-y-tight">
        <ShopFilterBar
          communities={communities}
          collections={collections}
          current={{
            search: searchParams.q,
            community: searchParams.community,
            collection: searchParams.collection,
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
            <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((item) => (
                <ProductCard key={item.code} item={item} />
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
    </>
  );
}
