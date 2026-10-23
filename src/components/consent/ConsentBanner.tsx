"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { OPEN_EVENT, readConsent, writeConsent } from "@/lib/consent";

/**
 * Shown only when the site has an optional script configured (see lib/site.ts):
 * with nothing optional to load, asking would be a banner that controls nothing.
 * Accepting is the only thing that lets <Analytics /> load anything.
 */
export function ConsentBanner({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (enabled && !readConsent()) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, [enabled]);

  useEffect(() => {
    if (open) first.current?.focus({ preventScroll: true });
  }, [open]);

  if (!enabled || !open) return null;
  const choose = (analytics: boolean) => {
    writeConsent(analytics);
    setOpen(false);
  };

  return (
    <div role="dialog" aria-modal="false" aria-labelledby="consent-title" className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-2xl rounded-2xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-20px_rgb(20_10_10/0.45)] sm:inset-x-6 sm:bottom-6">
      <h2 id="consent-title" className="font-display text-[1.1rem] text-ink">Cookies and analytics</h2>
      <p className="mt-2 text-[0.875rem] leading-relaxed text-ink/75">
        We always use the cookies the site needs to work. With your permission we would also load analytics to see which pages are used. Nothing optional loads unless you accept. <Link href="/cookies" className="text-brand underline">Cookie policy</Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button ref={first} type="button" onClick={() => choose(true)} className="min-h-[44px] rounded-[10px] bg-brand px-5 text-[0.875rem] font-medium text-white hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">Accept analytics</button>
        <button type="button" onClick={() => choose(false)} className="min-h-[44px] rounded-[10px] border border-ink/25 px-5 text-[0.875rem] font-medium text-ink hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">Essential only</button>
      </div>
    </div>
  );
}

/** A link-styled control that reopens the banner (footer and cookie policy). */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))} className={className ?? "text-brand underline"}>
      Cookie settings
    </button>
  );
}
