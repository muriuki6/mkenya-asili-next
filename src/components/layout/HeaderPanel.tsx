"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { HEADER_BOTTOM } from "./header-dims";

/**
 * A surface dropped from the header.
 *
 * `align="band"` is not a popover. It spans the full width of the window with
 * its content held to the same shell as the page beneath it, so the menu reads
 * as the next band of the document rather than a box floating over it. The
 * stitched seam along its top edge continues the one along the bottom of the
 * bar, which is what makes the two read as a single object. Nothing is dimmed
 * behind it: the page is still there, the menu is simply the next thing in it.
 *
 * `align="card"` drops the band chrome and hands the caller an aligned, animated
 * slot for a compact panel — used by the account popover, which is a box on
 * purpose, because it is about one person rather than a section of the site.
 *
 * Either way it unmounts on a delay rather than immediately so that it can
 * animate out. That delay is the only state this component holds.
 */
function usePresence(open: boolean, ms: number) {
  const [mounted, setMounted] = useState(open);

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    const t = window.setTimeout(() => setMounted(false), ms);
    return () => window.clearTimeout(t);
  }, [open, ms]);

  return mounted;
}

export function HeaderPanel({
  id,
  label,
  open,
  align = "band",
  flush = false,
  children
}: {
  id: string;
  /** Names the region for assistive tech, the way the link names its menu. */
  label: string;
  open: boolean;
  align?: "band" | "card";
  /** True on the home page, where there is no announcement bar above the header. */
  flush?: boolean;
  children: React.ReactNode;
}) {
  const mounted = usePresence(open, 260);
  if (!mounted) return null;

  return (
    <div
      id={id}
      role="group"
      aria-label={label}
      className={clsx(
        "fixed inset-x-0 z-40 origin-top",
        flush ? "top-[64px] lg:top-[76px]" : HEADER_BOTTOM,
        flush
          ? "max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain lg:max-h-[calc(100dvh-76px)]"
          : "max-h-[calc(100dvh-64px)] overflow-y-auto overscroll-contain sm:max-h-[calc(100dvh-96px)] lg:max-h-[calc(100dvh-108px)]",
        "transition-[opacity,transform] duration-[300ms] ease-editorial",
        open ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0",
        align === "band" && "panel-lift border-b border-ink/10 bg-bone"
      )}
    >
      {align === "band" && (
        <span aria-hidden="true" className="bead-thread block h-[3px] w-full text-ink/25" />
      )}
      {children}
    </div>
  );
}
