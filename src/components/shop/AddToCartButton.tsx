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
      <Button variant="outline" disabled>
        Sold
      </Button>
    );
  }

  return (
    <div className="text-right">
      <Button
        variant={state === "added" ? "outline" : "solid"}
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
        {isPending ? "Adding..." : state === "added" ? "Added to cart ✓" : "Add to cart"}
      </Button>
      {state === "error" && <p className="mt-1.5 text-meta text-danger">{error}</p>}
    </div>
  );
}
