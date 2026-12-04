import Link from "next/link";
import { Swatch } from "@/components/ui/Swatch";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";
import type { ShopListItem } from "@/components/shop/ShopProductCard";

/**
 * "Newly Added": the row at the top of the phone and tablet homepage.
 *
 * Which pieces are in it, and in what order, is an administrator's choice
 * (Admin, Featured content, Newly Added). This component only draws them: a small
 * square photograph (or the colourway when there is none), the name and the price,
 * in a row that scrolls sideways so it takes one short band of the screen. It is
 * not rendered at all when nothing is selected, so there is never an empty
 * heading or a placeholder row.
 */
export function NewlyAddedRow({
  items,
  images
}: {
  items: ShopListItem[];
  images: Map<string, { id: string; alt: string }>;
}) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="newly-added-title" className="mt-1">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="newly-added-title" className="font-display text-[1.25rem] font-semibold leading-tight text-ink">
          Newly <span className="text-brand">Added</span>
        </h2>
        <Link href="/shop?sort=newest#pieces" className="flex-none text-[13px] font-medium text-brand hover:text-brand-deep">
          View all <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      <ul className="relative -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:-mx-8 md:gap-4 md:px-8 [&::-webkit-scrollbar]:hidden">
        {items.map((item, i) => {
          const image = images.get(item.designSlug);
          return (
            <li key={item.code} className="w-[8.75rem] flex-none snap-start md:w-[10.5rem]">
              <Link
                href={`/shop/${item.code}`}
                className="group block overflow-hidden rounded-[14px] bg-white ring-1 ring-ink/10 shadow-[0_14px_28px_-22px_rgb(var(--hair-rgb)/0.55)] transition-shadow hover:ring-brand/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span className="relative block aspect-square overflow-hidden bg-bone-dim">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/product-image/${image.id}?size=thumb`}
                      alt=""
                      loading={i < 3 ? "eager" : "lazy"}
                      decoding="async"
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center">
                      <Swatch colors={item.designColors} size={84} beads={22} label={`Colourway of ${item.designName}`} />
                    </span>
                  )}
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-brand px-2 py-[3px] text-[10px] font-semibold uppercase leading-none tracking-wide text-bone">
                    New
                  </span>
                </span>
                <span className="block p-2.5">
                  <span className="line-clamp-2 block min-h-[2.4em] [overflow-wrap:anywhere] font-display text-[14px] font-semibold leading-[1.2] text-ink group-hover:text-brand">
                    {item.designName}
                    <span className="sr-only">, item {item.code}</span>
                  </span>
                  <span className="mt-1 block text-[15px] font-bold tabular-nums text-brand">{formatUSD(item.priceUSD)}</span>
                  <span className="block text-[11px] tabular-nums text-stone">{formatKes(usdToKes(item.priceUSD))}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
