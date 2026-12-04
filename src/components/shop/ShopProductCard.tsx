import Link from "next/link";
import { Swatch } from "@/components/ui/Swatch";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";
import { addToWishlistAction } from "@/lib/wishlist-actions";
import { ShopAddToCart } from "@/components/shop/ShopAddToCart";
import { EyeMark, HeartMark } from "@/components/shop/ShopGlyphs";
import type { ShopCardItem } from "@/components/shop/ProductCard";
import type { ShopBadge } from "@/lib/queries/shop-badges";

export type ShopListItem = ShopCardItem & { id: string };

const BADGE_TONE: Record<ShopBadge, string> = {
  New: "bg-[#3f9b4f]",
  Bestseller: "bg-brand",
  Trending: "bg-[#1f2f5a]",
  Hot: "bg-[#ee8a23]"
};

const round =
  "grid h-[40px] w-[40px] flex-none place-items-center rounded-[0.75rem] border-[1.5px] border-ink/15 bg-white text-ink transition-colors duration-200 hover:border-brand hover:text-brand md:h-[46px] md:w-[46px] md:rounded-[0.875rem] md:border-2";

/**
 * A card on the /shop listing: photograph (or the drawn colourway when there
 * is none), what the stock really is, the piece, its maker, both prices, and
 * the three things a visitor can do from here — add it to the cart, save its
 * design to the wishlist, open its page. All of it is read from the record.
 */
export function ShopProductCard({
  item,
  image,
  designId,
  inWishlist,
  badge,
  priority
}: {
  item: ShopListItem;
  image?: { id: string; alt: string } | null;
  designId?: string;
  inWishlist?: boolean;
  /** A label the piece has earned from the shop's records (see lib/queries/shop-badges.ts). */
  badge?: ShopBadge;
  priority?: boolean;
}) {
  const href = `/shop/${item.code}`;
  const inStock = item.stock > 0;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[1rem] bg-white md:rounded-[1.25rem] ring-1 ring-brand/10 shadow-[0_22px_46px_-34px_rgb(var(--hair-rgb)/0.55)] transition-shadow duration-300 hover:shadow-[0_30px_56px_-32px_rgb(var(--hair-rgb)/0.6)]">
      <div className="media relative aspect-[4/5] overflow-hidden bg-bone-dim md:aspect-[5/4]">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0 block">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/product-image/${image.id}?size=thumb`}
              alt=""
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover object-center transition-transform duration-[900ms] ease-editorial group-hover:scale-[1.035] motion-reduce:transition-none"
            />
          ) : (
            <span className="grid h-full w-full place-items-center">
              <Swatch colors={item.designColors} size={130} beads={28} label={`Colourway of ${item.designName}`} />
            </span>
          )}
        </Link>

        {badge && inStock ? (
          <span
            className={
              "pointer-events-none absolute left-2 top-2 inline-flex max-w-[calc(100%-3.25rem)] items-center rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold leading-none text-white md:left-3 md:top-3 md:max-w-[calc(100%-5rem)] md:px-3 md:py-1.5 md:text-[0.8125rem] " +
              BADGE_TONE[badge]
            }
          >
            {badge}
          </span>
        ) : (
          <span
            className={
              "pointer-events-none absolute left-2 top-2 inline-flex max-w-[calc(100%-3.25rem)] items-center gap-1.5 rounded-full px-2 py-1 text-[0.6875rem] font-medium leading-none md:left-3 md:top-3 md:max-w-[calc(100%-5rem)] md:px-3 md:py-1.5 md:text-[0.8125rem] " +
              (inStock ? "bg-white text-[#1d6b3a] ring-1 ring-[#2F6B3F]/25" : "bg-white text-stone ring-1 ring-ink/15")
            }
          >
            <span aria-hidden="true" className={"h-2 w-2 flex-none rounded-full " + (inStock ? "bg-[#2F6B3F]" : "bg-stone")} />
            {inStock ? "In Stock" : "Sold out"}
          </span>
        )}

        <div className="absolute right-2 top-2 md:right-3 md:top-3">
          {inWishlist ? (
            <Link
              href="/account/wishlist"
              aria-label={`${item.designName} is in your wishlist`}
              className="grid h-[34px] w-[34px] place-items-center rounded-full bg-white md:h-[40px] md:w-[40px] text-brand shadow-[0_8px_18px_-8px_rgb(var(--hair-rgb)/0.6)]"
            >
              <HeartMark filled />
            </Link>
          ) : designId ? (
            <form action={addToWishlistAction}>
              <input type="hidden" name="designId" value={designId} />
              <button
                type="submit"
                aria-label={`Save ${item.designName} to your wishlist`}
                className="grid h-[34px] w-[34px] place-items-center rounded-full bg-white md:h-[40px] md:w-[40px] text-ink shadow-[0_8px_18px_-8px_rgb(var(--hair-rgb)/0.6)] transition-colors hover:text-brand"
              >
                <HeartMark />
              </button>
            </form>
          ) : null}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-3 md:p-4">
        <h3 className="[overflow-wrap:anywhere] text-[0.9375rem] font-semibold leading-tight text-ink md:text-[1.0625rem]">
          <Link href={href} className="transition-colors duration-200 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            {item.designName}
            <span className="sr-only">, item {item.code}{priority ? ", one of the newest pieces" : ""}</span>
          </Link>
        </h3>
        <p className="mt-1 [overflow-wrap:anywhere] text-[0.75rem] leading-snug text-stone md:mt-1.5 md:text-[0.875rem]">Made by {item.artisanName}</p>
        <p className="mt-1 flex items-start gap-1 [overflow-wrap:anywhere] text-[0.75rem] leading-snug text-brand-deep md:block md:font-mono md:text-label md:uppercase md:tracking-wider">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-[2px] flex-none md:hidden">
            <path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z" />
            <circle cx="12" cy="9.500" r="2.500" />
          </svg>
          <span className="min-w-0">{item.communityName}</span>
        </p>

        <p className="mt-2.5 flex flex-col gap-0.5 md:mt-3 md:flex-row md:flex-wrap md:items-baseline md:gap-x-3 md:gap-y-1">
          <span className="text-[1.0625rem] font-bold tabular-nums text-brand md:order-2 md:text-[0.875rem] md:font-normal md:text-stone">{formatUSD(item.priceUSD)}</span>
          <span aria-hidden="true" className="hidden h-4 w-px self-center bg-ink/20 md:order-1 md:hidden" />
          <span className="text-[0.75rem] tabular-nums text-stone md:order-1 md:text-[1.375rem] md:font-bold md:leading-none md:text-ink">{formatKes(usdToKes(item.priceUSD))}</span>
        </p>

        <div className="mt-auto flex items-start gap-1.5 pt-3 md:gap-2.5 md:pt-4">
          <ShopAddToCart braceletId={item.id} name={item.designName} disabled={!inStock} />
          <Link href={href} aria-label={`View ${item.designName}`} className={`${round} md:hidden`}>
            <EyeMark />
          </Link>
          <Link
            href={href}
            className="inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border-[1.5px] border-brand/70 bg-white px-2.5 text-[0.875rem] font-medium text-brand-deep transition-colors duration-200 hover:bg-brand-tint/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand max-md:hidden"
          >
            <span className="min-w-0 leading-tight">
              View Details<span className="sr-only"> of {item.designName}</span>
            </span>
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

/** The first tile of the grid: why buying here supports the people who made it. */
export function ArtisanPromoTile() {
  return (
    <aside
      aria-label="Support Kenyan artisans"
      className="on-dark relative isolate flex min-h-[22rem] min-w-0 flex-col max-md:hidden justify-end overflow-hidden rounded-[1.25rem] bg-ink text-bone shadow-[0_22px_46px_-30px_rgb(var(--hair-rgb)/0.6)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/wild-acacia.webp" alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/95 via-black/60 to-black/15" />
      <div className="p-6 sm:p-7">
        <h3 className="[overflow-wrap:anywhere] font-display text-[1.75rem] font-semibold leading-[1.1] text-bone">Support Kenyan Artisans</h3>
        <p className="mt-3 [overflow-wrap:anywhere] text-[1rem] leading-snug text-bone/85">Together we keep our culture alive.</p>
        <Link
          href="/become-artisan"
          className="mt-6 inline-flex min-h-[46px] max-w-full items-center gap-2 rounded-full border border-bone/70 px-5 text-[0.9375rem] font-medium text-bone transition-colors hover:bg-bone hover:text-ink"
        >
          <span className="min-w-0 leading-tight">Learn More</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>
      <div
        aria-hidden="true"
        className="h-10 bg-brand [background-image:linear-gradient(45deg,rgb(255_255_255/0.22)_25%,transparent_25%,transparent_75%,rgb(255_255_255/0.22)_75%),linear-gradient(45deg,rgb(255_255_255/0.22)_25%,transparent_25%,transparent_75%,rgb(255_255_255/0.22)_75%)] [background-position:0_0,10px_10px] [background-size:20px_20px]"
      />
    </aside>
  );
}

/**
 * The phone's version of the promo: a slim two-column banner placed between
 * rows of the grid. Plain photograph and text, no pattern band.
 */
export function ArtisanPromoBanner() {
  return (
    <aside
      aria-label="Support Kenyan artisans"
      className="on-dark relative isolate col-span-2 flex min-w-0 items-end overflow-hidden rounded-[1rem] bg-ink text-bone shadow-[0_18px_36px_-26px_rgb(var(--hair-rgb)/0.6)] md:hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/wild-acacia.webp" alt="" loading="lazy" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/90 via-black/65 to-black/20" />
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4">
        <div className="min-w-0 flex-[1_1_9rem]">
          <h3 className="[overflow-wrap:anywhere] font-display text-[1.25rem] font-semibold leading-tight text-bone">Support Kenyan Artisans</h3>
          <p className="mt-1 [overflow-wrap:anywhere] text-[0.8125rem] leading-snug text-bone/85">Together we keep our culture alive.</p>
        </div>
        <Link
          href="/become-artisan"
          className="inline-flex min-h-[40px] max-w-full items-center gap-1.5 rounded-full border border-bone/70 px-4 text-[0.8125rem] font-medium text-bone"
        >
          <span className="min-w-0 leading-tight">Learn More</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>
    </aside>
  );
}
