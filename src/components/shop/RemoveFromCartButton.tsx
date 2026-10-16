"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeFromCart } from "@/lib/cart-actions";

export default function RemoveFromCartButton({ braceletId }: { braceletId: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          await removeFromCart(braceletId);
          router.refresh();
        })
      }
      className="text-xs font-semibold text-danger hover:underline disabled:opacity-50"
    >
      {isPending ? "Removing..." : "Remove"}
    </button>
  );
}
