"use client";

import { useState } from "react";
import { addToWishlistAction } from "@/lib/wishlist-actions";
import { Button } from "@/components/ui/Button";

export function WishlistButton({ designId, isInWishlist = false }: { designId: string; isInWishlist?: boolean }) {
  const [loading, setLoading] = useState(false);

  return (
    <form action={addToWishlistAction} onSubmit={() => setLoading(true)}>
      <input type="hidden" name="designId" value={designId} />
      <Button
        type="submit"
        variant="outline"
        className="w-full"
        disabled={loading || isInWishlist}
      >
        {loading ? "Saving..." : isInWishlist ? "In Wishlist" : "Add to Wishlist"}
      </Button>
    </form>
  );
}
