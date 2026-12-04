"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeFromCart } from "@/lib/cart-actions";
import { TrashMark } from "@/components/shop/OrderBits";

/**
 * Takes a piece out of the cart (the same action as ever). `text` is the red
 * "Remove" with its bin; `icon` is the small round bin over the photograph, which
 * is for a pointer only (the text button is the one a keyboard reaches).
 */
export default function RemoveFromCartButton({
  braceletId,
  name,
  variant = "text"
}: {
  braceletId: string;
  name?: string;
  variant?: "text" | "icon";
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function remove() {
    startTransition(async () => {
      await removeFromCart(braceletId);
      router.refresh();
    });
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={remove}
        tabIndex={-1}
        aria-hidden="true"
        className="grid h-9 w-9 place-items-center rounded-full bg-white text-brand shadow-[0_8px_18px_-8px_rgb(var(--hair-rgb)/0.6)] transition-colors hover:bg-brand-tint disabled:opacity-50"
      >
        <TrashMark size={18} />
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={remove}
      aria-label={name ? `Remove ${name} from your cart` : "Remove from your cart"}
      className="inline-flex min-h-[44px] items-center gap-2 text-[0.9375rem] font-semibold text-brand underline underline-offset-4 transition-colors hover:text-brand-deep disabled:opacity-50"
    >
      <TrashMark size={20} />
      {isPending ? "Removing..." : "Remove"}
    </button>
  );
}
