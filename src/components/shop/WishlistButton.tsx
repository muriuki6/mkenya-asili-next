"use client";

import { useState } from "react";
import { addToWishlistAction } from "@/lib/wishlist-actions";
import { Button } from "@/components/ui/Button";

export function WishlistButton({ designId, isInWishlist = false, returnTo }: { designId: string; isInWishlist?: boolean; returnTo?: string }) {
  const [loading, setLoading] = useState(false);

  return (
    <form action={addToWishlistAction} onSubmit={() => setLoading(true)}>
      <input type="hidden" name="designId" value={designId} />
      {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
      <Button
        type="submit"
        variant="outline"
        size="lg"
        className="w-full rounded-full border-brand text-brand-deep hover:bg-brand-tint/40"
        disabled={loading || isInWishlist}
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill={isInWishlist ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
          <path d="M12 20.500S3.500 15 3.500 9.200A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.500C20.500 15 12 20.500 12 20.500Z" />
        </svg>
        <span>{loading ? "Saving..." : isInWishlist ? "In Wishlist" : "Add to Wishlist"}</span>
      </Button>
    </form>
  );
}
