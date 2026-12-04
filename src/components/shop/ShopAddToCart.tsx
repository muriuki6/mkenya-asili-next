"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { addToCart } from "@/lib/cart-actions";
import { CartMark } from "@/components/shop/ShopGlyphs";

/**
 * "Add to Cart" on a listing card. The same `addToCart` action the product
 * page uses (the cart is a cookie, so it works signed out too); the header's
 * cart count is refreshed after it succeeds.
 */
export function ShopAddToCart({ braceletId, name, disabled }: { braceletId: string; name: string; disabled?: boolean }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<"idle" | "added" | "error">("idle");
  const [error, setError] = useState("");
  const router = useRouter();

  const base =
    "inline-flex min-h-[40px] w-full min-w-0 items-center justify-center gap-1.5 rounded-[0.75rem] px-2 text-[0.8125rem] font-medium transition-colors duration-200 disabled:cursor-not-allowed md:min-h-[44px] md:gap-1.5 md:rounded-full md:px-2.5 md:text-[0.875rem]";

  if (disabled) {
    return (
      <button type="button" disabled className={clsx(base, "border-[1.5px] border-ink/15 bg-white text-stone md:border-[1.5px]")}>
        Sold
      </button>
    );
  }

  return (
    <div className="min-w-0 flex-1">
      <button
        type="button"
        disabled={pending}
        aria-label={`${state === "added" ? "Added to cart" : "Add to cart"}: ${name}`}
        onClick={() =>
          start(async () => {
            const res = await addToCart(braceletId);
            if (res.ok) {
              setState("added");
              router.refresh();
            } else {
              setState("error");
              setError(res.error ?? "Couldn't add that to your cart.");
            }
          })
        }
        className={clsx(
          base,
          state === "added"
            ? "border-[1.5px] border-brand bg-white text-brand-deep md:border-[1.5px]"
            : "bg-brand text-bone shadow-[0_12px_24px_-14px_rgb(var(--brand-deep-rgb)/0.8)] hover:bg-brand-deep disabled:opacity-70"
        )}
      >
        <CartMark size={18} />
        <span className="min-w-0 leading-tight">
          {pending ? "Adding..." : state === "added" ? "Added ✓" : (
            <>
              Add<span className="max-[429px]:sr-only"> to Cart</span>
            </>
          )}
        </span>
      </button>
      {state === "error" && <p className="mt-1.5 text-meta text-danger">{error}</p>}
    </div>
  );
}
