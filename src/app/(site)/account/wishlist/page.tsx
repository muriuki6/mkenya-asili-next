import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { getUserWishlist } from "@/lib/queries/wishlist";
import { removeFromWishlistAction, addToCartFromWishlistAction } from "@/lib/wishlist-actions";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatUSD } from "@/lib/money";

export const metadata: Metadata = {
  title: "My Wishlist | Mkenya Asili"
};

export default async function WishlistPage() {
  const user = await requireUser("/account/wishlist");
  const wishlist = await getUserWishlist(user.id);

  return (
    <Container className="py-12">
      <header className="mb-8">
        <h1 className="font-display text-3xl">My Wishlist</h1>
        <p className="mt-2 text-stone">
          Saved pieces you&apos;d like to keep for later
        </p>
      </header>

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
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {wishlist.map((item) => (
            <div
              key={item.id}
              className="rounded-[3px] border border-ink/15 bg-bone p-6"
            >
              <div className="mb-4">
                <Link
                  href={`/shop/${item.designSlug}`}
                  className="font-medium text-ink hover:text-brand"
                >
                  {item.designName}
                </Link>
                <p className="mt-1 text-sm text-stone">
                  {item.artisanName} · {item.communityName}
                </p>
                <p className="mt-2 font-mono text-sm">
                  {formatUSD(item.priceUSD ?? 0)}
                </p>
              </div>

              {item.isInStock ? (
                <form action={addToCartFromWishlistAction} className="mb-2">
                  <input type="hidden" name="designId" value={item.designId} />
                  <Button type="submit" variant="outline" className="w-full">
                    Add to Cart
                  </Button>
                </form>
              ) : (
                <p className="mb-2 text-sm text-red-600">
                  This item is currently unavailable
                </p>
              )}

              <form action={removeFromWishlistAction}>
                <input type="hidden" name="wishlistItemId" value={item.id} />
                <Button type="submit" variant="outline" className="w-full">
                  Remove
                </Button>
              </form>
            </div>
          ))}
        </div>
      )}
    </Container>
  );
}
