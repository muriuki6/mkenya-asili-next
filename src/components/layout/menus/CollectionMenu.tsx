"use client";

import Link from "next/link";
import { ProductImage } from "@/components/ui/ProductImage";
import { formatKes, usdToKes } from "@/lib/money";
import { GroupLabel, MenuChip, MenuRow } from "./parts";
import type { HeaderCollection, HeaderPiece } from "@/lib/header-data";

/**
 * The Collection dropdown.
 *
 * Three ways in, then the live collections as picture cards, the categories as short
 * pills, then the three newest pieces. It stays one narrow column so it never covers more of
 * the page than it has to.
 *
 * Every destination is a URL the site already serves: collections are the
 * published ones (`/collections/[slug]`), categories are the published category
 * names the shop filters by (`/shop?category=`), and the sort is one the shop
 * route accepts. Each piece shows its design's photograph through `ProductImage`, the
 * component every other listing uses: the same photo the shop card shows, or its flat
 * "no photo yet" panel. Nothing is drawn and no stock photo stands in for the piece.
 */
/**
 * A collection as a small picture card: the same cover photograph its own card uses (the one
 * chosen in admin, or the first photographed design inside it) with its name on the picture.
 * With no photograph it is the site's flat "no photo yet" panel with the name in ink.
 */
function CollectionTile({ collection: c, onNavigate }: { collection: HeaderCollection; onNavigate: () => void }) {
  const hasPhoto = Boolean(c.coverImageId);
  return (
    <Link
      href={`/collections/${encodeURIComponent(c.slug)}`}
      onClick={onNavigate}
      className="group relative block overflow-hidden rounded-xl ring-1 ring-ink/10 transition-shadow duration-200 hover:ring-brand/50 focus-visible:ring-2 focus-visible:ring-brand"
    >
      <ProductImage
        imageId={c.coverImageId}
        alt=""
        placeholderSize="sm"
        size="thumb"
        sizes="190px"
        className="aspect-[16/10] w-full"
        imgClassName="transition-transform duration-500 ease-editorial group-hover:scale-105 motion-reduce:transition-none"
      />
      {hasPhoto && (
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[85%] bg-gradient-to-t from-ink/90 via-ink/50 to-transparent" />
      )}
      <span className="absolute inset-x-0 bottom-0 block p-2.5">
        <span
          className={`block truncate font-display text-[0.9375rem] leading-tight ${hasPhoto ? "text-bone [text-shadow:0_1px_2px_rgb(0_0_0/0.45)]" : "text-ink"}`}
        >
          {c.label}
        </span>
        <span
          className={`mt-0.5 block truncate font-mono text-[0.75rem] uppercase tracking-wider ${hasPhoto ? "text-bone/80" : "text-stone"}`}
        >
          {c.pieceCount === 0 ? "None on sale" : `${c.pieceCount} ${c.pieceCount === 1 ? "piece" : "pieces"}`}
        </span>
      </span>
    </Link>
  );
}

export function CollectionMenu({
  collectionLinks,
  categories,
  pieces,
  onNavigate
}: {
  collectionLinks: HeaderCollection[];
  categories: string[];
  pieces: HeaderPiece[];
  onNavigate: () => void;
}) {
  const newest = pieces.slice(0, 3);

  return (
    <div className="p-2">
      <nav aria-label="Ways into the collection">
        <ul>
          <li>
            <MenuRow href="/shop" title="Every piece" hint="Everything in stock, one of a kind" onNavigate={onNavigate} />
          </li>
          <li>
            <MenuRow href="/collections" title="All collections" hint="Curated sets, each with a story" onNavigate={onNavigate} />
          </li>
          <li>
            <MenuRow href="/shop?sort=newest" title="Newest arrivals" hint="Fresh off the bench" onNavigate={onNavigate} />
          </li>
        </ul>
      </nav>

      {collectionLinks.length > 0 && (
        <nav aria-label="Collections">
          <GroupLabel>Collections</GroupLabel>
          <ul className="grid grid-cols-2 gap-2 px-2.5 pb-1">
            {collectionLinks.slice(0, 4).map((c, i, all) => (
              <li key={c.slug} className={all.length % 2 === 1 && i === all.length - 1 ? "col-span-2" : undefined}>
                <CollectionTile collection={c} onNavigate={onNavigate} />
              </li>
            ))}
          </ul>
        </nav>
      )}

      {categories.length > 0 && (
        <nav aria-label="Categories">
          <GroupLabel>Categories</GroupLabel>
          <ul className="flex flex-wrap gap-2 px-2.5 pb-1">
            {categories.map((c) => (
              <li key={c}>
                <MenuChip href={`/shop?category=${encodeURIComponent(c)}`} onNavigate={onNavigate}>
                  {c}
                </MenuChip>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {newest.length > 0 && (
        <section aria-label="Newest pieces">
          <GroupLabel>New in</GroupLabel>
          <ul>
            {newest.map((p) => (
              <li key={p.code}>
                <Link
                  href={`/shop/${p.code}`}
                  onClick={onNavigate}
                  className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors duration-150 hover:bg-brand-tint/40 focus-visible:bg-brand-tint/40"
                >
                  <ProductImage
                    imageId={p.imageId}
                    alt={p.imageAlt || `${p.designName}, beaded bracelet`}
                    placeholderSize="sm"
                    size="thumb"
                    width={56}
                    height={56}
                    className="h-14 w-14 flex-none rounded-xl ring-1 ring-ink/10"
                    imgClassName="transition-transform duration-500 ease-editorial group-hover:scale-105 motion-reduce:transition-none"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-[1rem] leading-tight text-ink group-hover:text-brand">
                      {p.designName}
                    </span>
                    <span className="mt-0.5 block truncate text-[0.8125rem] text-stone">{p.communityName}</span>
                  </span>
                  <span className="flex-none font-mono text-[0.8125rem] tabular-nums text-stone">
                    {formatKes(usdToKes(p.priceUSD))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
