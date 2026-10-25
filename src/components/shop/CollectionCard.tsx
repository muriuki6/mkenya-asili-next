import Link from "next/link";
import { ProductImage } from "@/components/ui/ProductImage";
import type { TaxonomyCard } from "@/lib/queries/collections";

/**
 * A collection as a cover.
 *
 * The photograph is the one chosen in admin (or the first photographed design
 * inside it). The ring is strung from the colourways of the pieces on sale in
 * it. With no photograph the shared neutral placeholder is used.
 */
export function CollectionCard({ card, priority = false }: { card: TaxonomyCard; priority?: boolean }) {
  const available =
    card.pieceCount === 0 ? "Nothing on sale right now" : `${card.pieceCount} ${card.pieceCount === 1 ? "piece" : "pieces"} available`;

  return (
    <Link href={`/collections/${card.slug}`} className="group flex flex-col">
      <div className="media relative aspect-[4/5] overflow-hidden bg-ink">
        <ProductImage imageId={card.coverImageId} alt={`${card.label} collection`} priority={priority} size="full" placeholderSize="lg" className="h-full w-full" imgClassName="transition-transform duration-[900ms] ease-editorial group-hover:scale-[1.04]" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/60 to-transparent" />
        {card.featured && (
          <span className="absolute left-4 top-4 bg-brand px-2.5 py-1 font-mono text-label uppercase tracking-wider text-bone">Featured</span>
        )}
      </div>
      <div className="mt-4 border-b border-ink/12 pb-5">
        <p className="font-mono text-label uppercase tracking-wider text-brand">{available}</p>
        <h3 className="mt-2 font-display text-[1.5rem] leading-tight text-ink transition-colors group-hover:text-brand">{card.label}</h3>
        {card.description && <p className="mt-2 line-clamp-2 max-w-measure text-[0.9375rem] leading-relaxed text-stone">{card.description}</p>}
        <span className="mt-4 inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-brand">
          Explore <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
        </span>
      </div>
    </Link>
  );
}
