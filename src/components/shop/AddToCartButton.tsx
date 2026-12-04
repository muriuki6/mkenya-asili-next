"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { addToCart } from "@/lib/cart-actions";

export default function AddToCartButton({
  braceletId,
  disabled
}: {
  braceletId: string;
  disabled?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<"idle" | "added" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  if (disabled) {
    return (
      <Button variant="outline" size="lg" className="w-full rounded-full" disabled>
        Sold
      </Button>
    );
  }

  return (
    <div>
      <Button
        variant={state === "added" ? "outline" : "solid"}
        size="lg"
        className="w-full rounded-full"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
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
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
          <path d="M3.500 4h2.200l2 11h9.600l1.900-8H6.800" />
          <circle cx="9.500" cy="19" r="1.300" />
          <circle cx="16.500" cy="19" r="1.300" />
        </svg>
        <span>{isPending ? "Adding..." : state === "added" ? "Added to cart ✓" : "Add to cart"}</span>
      </Button>
      {state === "error" && <p className="mt-1.5 text-meta text-danger">{error}</p>}
    </div>
  );
}
