"use client";

import { useEffect, useState } from "react";

/**
 * A mobile-only bar that appears once the real add-to-cart controls scroll out
 * of view, and takes the shopper back to them. It deliberately does not add to
 * the cart itself: one control, one place, no second copy of the cart logic.
 */
export function StickyBuyBar({ targetId, name, price, available }: { targetId: string; name: string; price: string; available: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setShow(!e!.isIntersecting && e!.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);
  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-ink/10 bg-white/95 px-4 py-3 shadow-[0_-12px_30px_-20px_rgb(20_10_10/0.4)] backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <div className="min-w-0">
        <p className="truncate text-[0.8125rem] text-ink">{name}</p>
        <p className="font-display text-[1.05rem] tabular-nums text-ink">{price}</p>
      </div>
      <a href={`#${targetId}`} className="inline-flex min-h-[44px] flex-none items-center rounded-[10px] bg-brand px-5 text-[0.875rem] font-medium text-white">
        {available ? "Add to cart" : "View"}
      </a>
    </div>
  );
}
