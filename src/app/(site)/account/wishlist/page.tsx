import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { getUserWishlist } from "@/lib/queries/wishlist";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import { removeFromWishlistAction, addToCartFromWishlistAction } from "@/lib/wishlist-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { Swatch } from "@/components/ui/Swatch";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";
import { AccountHeading, AIcon, ACARD, PILL_SOLID, PILL_OUTLINE } from "@/components/account/AccountBits";

export const metadata: Metadata = {
  title: "My Wishlist | Mkenya Asili"
};

export default async function WishlistPage() {
  const user = await requireUser("/account/wishlist");
  const wishlist = await getUserWishlist(user.id);
  const images = await getPrimaryImagesBySlug(wishlist.map((w) => w.designSlug));

  return (
    <div className="space-y-5">
      <AccountHeading title="My Wishlist" lede="Saved pieces you’d like to keep for later" />

      {wishlist.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          body="Start exploring the collection and save pieces you love."
          action={
            <Link href="/shop" className="text-brand underline underline-offset-4">
              Browse the Collection
            </Link>
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {wishlist.map((item) => {
            const image = images.get(item.designSlug);
            const price = item.priceUSD ?? 0;
            return (
              <li key={item.id} className={`${ACARD} flex min-w-0 flex-col overflow-hidden`}>
                <Link href={`/shop/${item.designSlug}`} tabIndex={-1} aria-hidden="true" className="relative block aspect-square overflow-hidden bg-bone-dim">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/product-image/${image.id}?size=thumb`} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  ) : (
                    <span className="grid h-full w-full place-items-center">
                      <Swatch colors={item.designColors} size={110} beads={26} label="" />
                    </span>
                  )}
                  <span
                    className={
                      "absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-white px-2 py-1 text-[11px] font-medium leading-none ring-1 " +
                      (item.isInStock ? "text-[#1d6b3a] ring-[#2F6B3F]/25" : "text-stone ring-ink/15")
                    }
                  >
                    <span aria-hidden="true" className={"h-1.5 w-1.5 rounded-full " + (item.isInStock ? "bg-[#2F6B3F]" : "bg-stone")} />
                    {item.isInStock ? "In Stock" : "Unavailable"}
                  </span>
                </Link>

                <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
                  <h2 className="[overflow-wrap:anywhere] font-display text-[1rem] font-semibold leading-tight text-ink sm:text-[1.125rem]">
                    <Link href={`/shop/${item.designSlug}`} className="transition-colors hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                      {item.designName}
                    </Link>
                  </h2>
                  <p className="mt-1 flex items-start gap-1.5 text-[0.8125rem] leading-snug text-stone sm:text-[0.875rem]">
                    <AIcon name="user" size={14} className="mt-0.5" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{item.artisanName}</span>
                  </p>
                  <p className="mt-0.5 flex items-start gap-1.5 text-[0.8125rem] leading-snug text-stone sm:text-[0.875rem]">
                    <AIcon name="pin" size={14} className="mt-0.5 text-brand" />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{item.communityName}</span>
                  </p>
                  <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[1.125rem] font-bold tabular-nums text-brand sm:text-[1.25rem]">{formatUSD(price)}</span>
                    <span className="text-[0.8125rem] tabular-nums text-stone">{formatKes(usdToKes(price))}</span>
                  </p>

                  <div className="mt-auto flex flex-col gap-2 pt-3">
                    {item.isInStock ? (
                      <form action={addToCartFromWishlistAction}>
                        <input type="hidden" name="designId" value={item.designId} />
                        <button type="submit" className={`${PILL_SOLID} w-full !min-h-[42px] !px-3 !text-[0.875rem]`}>
                          <AIcon name="cart" size={17} />
                          Add to Cart
                        </button>
                      </form>
                    ) : (
                      <p className="text-[0.8125rem] text-danger">This item is currently unavailable</p>
                    )}
                    <form action={removeFromWishlistAction}>
                      <input type="hidden" name="wishlistItemId" value={item.id} />
                      <button type="submit" className={`${PILL_OUTLINE} w-full !min-h-[42px] !px-3 !text-[0.875rem]`}>
                        <AIcon name="trash" size={16} />
                        Remove
                        <span className="sr-only"> {item.designName} from your wishlist</span>
                      </button>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
