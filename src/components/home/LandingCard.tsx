import Link from "next/link";
import { Swatch } from "@/components/ui/Swatch";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";
import { addToWishlistAction } from "@/lib/wishlist-actions";
import { LandingCartButtons } from "@/components/home/LandingCartButtons";
import { HeartMark } from "@/components/shop/ShopGlyphs";
import type { ShopListItem } from "@/components/shop/ShopProductCard";

/**
 * One piece on the phone and tablet landing page: photograph (or the drawn
 * colourway when there is none), what the stock really is, the piece, its
 * maker and community, both prices, and two ways to act. Everything is read
 * from the record; nothing here is written by hand.
 */
export function LandingCard({
  item,
  image,
  designId,
  inWishlist,
  priority
}: {
  item: ShopListItem;
  image?: { id: string; alt: string } | null;
  designId?: string;
  inWishlist?: boolean;
  priority?: boolean;
}) {
  const href = `/shop/${item.code}`;
  const inStock = item.stock > 0;

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-[14px] bg-white ring-1 ring-ink/10 shadow-[0_18px_36px_-28px_rgb(var(--hair-rgb)/0.55)]">
      <div className="media relative aspect-[1/1] overflow-hidden bg-bone-dim">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0 block">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/product-image/${image.id}?size=thumb`}
              alt=""
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <span className="grid h-full w-full place-items-center">
              <Swatch colors={item.designColors} size={110} beads={26} label={`Colourway of ${item.designName}`} />
            </span>
          )}
        </Link>

        <span
          className={
            "pointer-events-none absolute left-2 top-2 inline-flex max-w-[calc(100%-3.25rem)] items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium leading-none " +
            (inStock ? "bg-white text-[#1d6b3a] ring-1 ring-[#2F6B3F]/25" : "bg-white text-stone ring-1 ring-ink/15")
          }
        >
          <span aria-hidden="true" className={"h-1.5 w-1.5 flex-none rounded-full " + (inStock ? "bg-[#2F6B3F]" : "bg-stone")} />
          {inStock ? "In Stock" : "Sold out"}
        </span>

        <div className="absolute right-2 top-2">
          {inWishlist ? (
            <Link
              href="/account/wishlist"
              aria-label={`${item.designName} is in your wishlist`}
              className="grid h-[32px] w-[32px] place-items-center rounded-full bg-white text-brand shadow-[0_8px_18px_-8px_rgb(var(--hair-rgb)/0.6)]"
            >
              <HeartMark size={18} filled />
            </Link>
          ) : designId ? (
            <form action={addToWishlistAction}>
              <input type="hidden" name="designId" value={designId} />
              <button
                type="submit"
                aria-label={`Save ${item.designName} to your wishlist`}
                className="grid h-[32px] w-[32px] place-items-center rounded-full bg-white text-ink shadow-[0_8px_18px_-8px_rgb(var(--hair-rgb)/0.6)] transition-colors hover:text-brand"
              >
                <HeartMark size={18} />
              </button>
            </form>
          ) : null}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-2.5 sm:p-3.5">
        <h3 className="[overflow-wrap:anywhere] font-display text-[15px] font-semibold leading-tight text-ink sm:text-[17px]">
          <Link href={href} className="transition-colors duration-200 hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            {item.designName}
            <span className="sr-only">, item {item.code}</span>
          </Link>
        </h3>

        <p className="mt-1.5 flex items-start gap-1 [overflow-wrap:anywhere] text-[12px] leading-snug text-stone">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-[2px] flex-none">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.500 20.500c.8-3.800 3.700-6 7.500-6s6.700 2.200 7.500 6" />
          </svg>
          <span className="min-w-0">Made by {item.artisanName}</span>
        </p>
        <p className="mt-1 flex items-start gap-1 [overflow-wrap:anywhere] text-[12px] leading-snug text-stone">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-[2px] flex-none text-brand">
            <path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z" />
            <circle cx="12" cy="9.500" r="2.500" />
          </svg>
          <span className="min-w-0">{item.communityName}</span>
        </p>

        <p className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[17px] font-bold tabular-nums text-brand sm:text-[19px]">{formatUSD(item.priceUSD)}</span>
          <span className="text-[12px] tabular-nums text-stone">{formatKes(usdToKes(item.priceUSD))}</span>
        </p>

        <div className="mt-auto pt-2.5">
          <LandingCartButtons braceletId={item.id} name={item.designName} disabled={!inStock} />
        </div>
      </div>
    </article>
  );
}
