"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { clearCartCookie } from "@/lib/cart-actions";

export function ClearCartButton() {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(async () => { await clearCartCookie(); router.refresh(); })}
      className="min-h-11 rounded-full border border-ink/20 px-4 font-mono text-label uppercase tracking-wider text-stone transition-colors hover:border-danger hover:text-danger disabled:opacity-50"
    >
      {pending ? "Clearing…" : "Clear cart"}
    </button>
  );
}
