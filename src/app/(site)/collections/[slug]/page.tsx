import { parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedCollection } from "@/lib/queries/collections";
import { getShopListing } from "@/lib/queries/shop";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import { ProductCard } from "@/components/shop/ProductCard";
import { BeadRing } from "@/components/account/BeadRing";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { CtaLink } from "@/components/ui/Button";
import { ringBeads } from "@/lib/bead-ring";

// Catalogue data and the signed-in header: render per request, never bake at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const c = await getPublishedCollection(params.slug);
  if (!c) return { title: "Collection not found" };
  return { title: c.label, description: c.description || `${c.label}: one-off Kenyan beadwork with a digital passport.` };
}

export default async function CollectionPage({ params, searchParams }: { params: { slug: string }; searchParams: { page?: string } }) {
  const collection = await getPublishedCollection(params.slug);
  if (!collection) notFound();

  const page = parsePage(searchParams.page);
  const { items, totalPages } = await getShopListing({ collection: collection.label, sort: "newest", page, pageSize: 12 });
  const primaryImages = await getPrimaryImagesBySlug(items.map((i) => i.designSlug));

  return (
    <div className="collections-page">
      <section className="relative isolate overflow-hidden bg-ink text-bone">
        {collection.coverImageId && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/product-image/${collection.coverImageId}`}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="absolute inset-0 -z-10 h-full w-full object-cover opacity-45"
          />
        )}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/70 to-ink/20" />
        <Container className="grid items-end gap-10 py-20 sm:py-28 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="max-w-2xl">
            <p className="eyebrow-inv">Collection</p>
            <h1 className="mt-4 font-display text-[clamp(2.6rem,1.8rem+4vw,5rem)] leading-[0.98] text-bone">{collection.label}</h1>
            {collection.description && <p className="mt-5 max-w-xl text-[1.05rem] leading-relaxed text-bone/80">{collection.description}</p>}
            <p className="mt-6 font-mono text-label uppercase tracking-wider text-bone/70">
              {collection.pieceCount} {collection.pieceCount === 1 ? "piece" : "pieces"} available · {collection.designCount} {collection.designCount === 1 ? "design" : "designs"}
            </p>
          </div>
          <BeadRing beads={ringBeads(collection.colors)} size={168} className="hidden text-bone lg:block" label={`${collection.label} colour ring`} />
        </Container>
      </section>

      <Container className="py-14">
        {items.length === 0 ? (
          <EmptyState
            title="Nothing from this collection is available right now"
            body="Every piece is made once. See what else is on offer."
            action={<CtaLink href="/shop">Browse all pieces</CtaLink>}
          />
        ) : (
          <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <ProductCard key={item.code} item={item} image={primaryImages.get(item.designSlug) ?? null} motion={false} />
            ))}
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} basePath={`/collections/${collection.slug}`} />
      </Container>
    </div>
  );
}
