import Link from "next/link";
import { BeadRing } from "@/components/account/BeadRing";
import { ringBeads } from "@/lib/bead-ring";
import type { TaxonomyCard } from "@/lib/queries/collections";

/**
 * A collection as a cover with a ring.
 *
 * The photograph is the one chosen in admin (or the first photographed design
 * inside it). The ring is strung from the colourways of the pieces on sale in
 * it, so a collection's palette is visible before you open it. With no
 * photograph the ring itself becomes the cover, instead of a stock picture.
 */
export function CollectionCard({ card, priority = false }: { card: TaxonomyCard; priority?: boolean }) {
  const beads = ringBeads(card.colors);
  const available =
    card.pieceCount === 0 ? "Nothing on sale right now" : `${card.pieceCount} ${card.pieceCount === 1 ? "piece" : "pieces"} available`;

  return (
    <Link href={`/collections/${card.slug}`} className="group flex flex-col">
      <div className="media relative aspect-[4/5] overflow-hidden bg-ink">
        {card.coverImageId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/product-image/${card.coverImageId}`}
            alt={`A piece from the ${card.label}`}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-[900ms] ease-editorial group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-bone">
            <BeadRing beads={beads} size={200} label={`${card.label} colour ring`} />
          </div>
        )}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/60 to-transparent" />
        {card.coverImageId && beads.length > 0 && (
          <span className="absolute bottom-4 right-4 grid h-[5.5rem] w-[5.5rem] place-items-center rounded-full bg-bone shadow-xl">
            <BeadRing beads={beads} size={76} className="text-ink" />
          </span>
        )}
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
