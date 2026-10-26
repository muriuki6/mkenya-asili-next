import type { Metadata } from "next";
import Link from "next/link";
import { listPublishedCollections, listPublishedCategories } from "@/lib/queries/collections";
import { CollectionCard } from "@/components/shop/CollectionCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { Photo } from "@/components/media/Photo";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { CtaLink } from "@/components/ui/Button";

// Catalogue data and the signed-in header: render per request, never bake at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collections",
  description: "Collections of one-off Kenyan beadwork, each made by a named artisan and registered with a digital passport."
};

export default async function CollectionsPage() {
  const [collections, categories] = await Promise.all([listPublishedCollections(), listPublishedCategories()]);

  return (
    <div className="collections-page">
      <PageHeader
        eyebrow="Browse by collection"
        title="Our Collections"
        lede="Authentic Kenyan beadwork, crafted by real artisans. Each collection is strung in the colours of the pieces inside it."
        photo={<Photo name="feat-beadwork-set" ratio="panorama" priority sizes="(min-width: 1024px) 68vw, 100vw" className="!h-full !aspect-auto" imgClassName="object-cover object-center" />}
      >
        {categories.length > 0 && (
          <nav aria-label="Browse by category" className="mt-10 flex flex-wrap gap-2">
            <span className="rounded-full bg-brand px-5 py-2 text-[0.8125rem] font-medium text-white">All</span>
            {categories.map((c) => (
              <Link key={c.id} href={`/shop?category=${encodeURIComponent(c.label)}`} className="rounded-full border border-ink/15 bg-white px-5 py-2 text-[0.8125rem] text-ink/80 transition-colors hover:border-brand hover:text-brand-deep">
                {c.label}
              </Link>
            ))}
          </nav>
        )}
      </PageHeader>

      <Container className="pb-16 pt-4">
        {collections.length === 0 ? (
          <EmptyState
            title="No collections are published yet"
            body="Pieces are still available to browse in the full catalogue."
            action={<CtaLink href="/shop">Browse all pieces</CtaLink>}
          />
        ) : (
          <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((c, i) => (
              <CollectionCard key={c.id} card={c} priority={i < 3} />
            ))}
          </div>
        )}

        <section aria-labelledby="forms-heading" className="mt-24">
          <p className="eyebrow flex items-center gap-3"><span aria-hidden="true" className="h-px w-8 bg-brand/40" />The craft in its many forms</p>
          <h2 id="forms-heading" className="mt-4 font-display text-title-sm text-ink">Beadwork beyond the bracelet.</h2>
          <p className="mt-3 max-w-prose text-stone">Photography of the forms Kenyan beadwork takes: earrings, collars and handbags. These images show the craft; pieces available to buy are the ones listed above and in the shop.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(["feat-earrings-wood", "feat-necklace-bust", "feat-handbag", "feat-earrings-rock"] as const).map((n) => (
              <Photo key={n} name={n} ratio="land" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 92vw" className="paper-card overflow-hidden !rounded-[14px]" />
            ))}
          </div>
        </section>
      </Container>
    </div>
  );
}
