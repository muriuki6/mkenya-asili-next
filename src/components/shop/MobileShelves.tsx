import { ShopProductCard, type ShopListItem } from "@/components/shop/ShopProductCard";

export type ShelfEntry = {
  item: ShopListItem;
  image: { id: string; alt: string } | null;
  designId?: string;
  inWishlist: boolean;
};

export type Shelf = { key: string; title: string; caption: string; entries: ShelfEntry[] };

/**
 * Phones only: the newest pieces and the featured ones as sideways shelves, so
 * something to buy is on screen before the long grid starts. Every card is the
 * same card the grid uses, so cart, wishlist and details work identically.
 */
export function MobileShelves({ shelves }: { shelves: Shelf[] }) {
  const live = shelves.filter((s) => s.entries.length > 0);
  if (live.length === 0) return null;
  return (
    <div className="mt-6 space-y-7 md:hidden">
      {live.map((shelf) => (
        <section key={shelf.key} aria-labelledby={`shelf-${shelf.key}`}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 id={`shelf-${shelf.key}`} className="min-w-0 [overflow-wrap:anywhere] font-display text-[1.3rem] font-semibold leading-tight text-ink">
              {shelf.title}
            </h2>
            <p className="flex-none font-mono text-[0.6875rem] uppercase tracking-wider text-stone">{shelf.caption}</p>
          </div>
          <ul className="relative -mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {shelf.entries.map((e) => (
              <li key={e.item.code} className="relative flex w-[44vw] min-w-[9.5rem] max-w-[12.5rem] flex-none snap-start">
                <div className="flex w-full min-w-0">
                  <div className="min-w-0 flex-1 [&>article]:w-full">
                    <ShopProductCard item={e.item} image={e.image} designId={e.designId} inWishlist={e.inWishlist} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
