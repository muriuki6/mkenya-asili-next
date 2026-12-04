"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { addToCart } from "@/lib/cart-actions";

/**
 * "Add to Cart" and "Order" on a landing-page card. Both use the cart the rest
 * of the shop uses (`addToCart`, a cookie, so it works signed out too).
 * "Add to Cart" stays on the page and refreshes the header's count; "Order"
 * adds the piece and goes straight to the cart, where checkout starts.
 */
function CartIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="flex-none max-[359px]:hidden">
      <path d="M3 4h2.500l2.200 11h10.300l2-8H6.800" />
      <circle cx="9.500" cy="19.500" r="1.400" />
      <circle cx="17" cy="19.500" r="1.400" />
    </svg>
  );
}

function ClipboardIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="flex-none max-[359px]:hidden">
      <rect x="5" y="4.500" width="14" height="16.500" rx="2" />
      <path d="M9 4.500V3.800A.8.8 0 0 1 9.800 3h4.400a.8.8 0 0 1 .8.8v.7" />
      <path d="M8.500 11h7M8.500 15h5" />
    </svg>
  );
}

export function LandingCartButtons({ braceletId, name, disabled }: { braceletId: string; name: string; disabled?: boolean }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<"idle" | "added" | "error">("idle");
  const [error, setError] = useState("");
  const router = useRouter();

  const base =
    "inline-flex min-h-[38px] min-w-0 items-center justify-center gap-1 rounded-[10px] px-1.5 text-[11.5px] font-medium leading-tight transition-colors duration-200 disabled:cursor-not-allowed sm:min-h-[42px] sm:gap-1.5 sm:px-3 sm:text-[13px]";

  if (disabled) {
    return (
      <button type="button" disabled className={clsx(base, "w-full border-[1.5px] border-ink/15 bg-white text-stone")}>
        Sold out
      </button>
    );
  }

  const run = (after?: () => void) =>
    start(async () => {
      const res = await addToCart(braceletId);
      if (res.ok) {
        setState("added");
        router.refresh();
        after?.();
      } else {
        setState("error");
        setError(res.error ?? "Couldn't add that to your cart.");
      }
    });

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={pending}
          aria-label={`${state === "added" ? "Added to cart" : "Add to cart"}: ${name}`}
          onClick={() => run()}
          className={clsx(
            base,
            "flex-[3_1_5.25rem]",
            state === "added"
              ? "border-[1.5px] border-brand bg-white text-brand-deep"
              : "bg-brand text-bone shadow-[0_10px_20px_-12px_rgb(var(--brand-deep-rgb)/0.8)] hover:bg-brand-deep disabled:opacity-70"
          )}
        >
          <CartIcon />
          <span className="min-w-0 [overflow-wrap:anywhere]">{pending ? "Adding..." : state === "added" ? "Added" : "Add to Cart"}</span>
        </button>
        <button
          type="button"
          disabled={pending}
          aria-label={`Order now: ${name}`}
          onClick={() => run(() => router.push("/cart"))}
          className={clsx(base, "flex-[2_1_3.5rem] border-[1.5px] border-brand bg-white text-brand-deep hover:bg-brand-tint/40 disabled:opacity-70")}
        >
          <ClipboardIcon />
          <span className="min-w-0">Order</span>
        </button>
      </div>
      {state === "error" && <p className="mt-1.5 text-[12px] leading-snug text-danger">{error}</p>}
    </div>
  );
}
