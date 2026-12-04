"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import clsx from "clsx";

/**
 * A small card that hangs under the label that opened it.
 *
 * Why a card and not a band across the page. The first design opened a panel as
 * wide as the window and as tall as a screen of content, which covered whatever
 * the visitor was reading. This one is only as big as its own content, sits just
 * under its label with a small pointer toward it, and leaves the rest of the page
 * in view. Nothing is dimmed behind it.
 *
 * It is positioned from the nearest `relative` ancestor (the nav item, or the
 * account control). Two things keep it on screen on any window:
 *  - after it renders it measures itself and slides sideways just enough to stay
 *    12px inside the window, and the pointer keeps aiming at the label;
 *  - its height is capped to the window and it scrolls inside itself if needed.
 *
 * The transparent strip above the card (`pt-*`) belongs to the card, so the
 * pointer can travel from the label into the card without ever leaving it, and
 * the menu does not close on the way.
 *
 * It unmounts on a delay rather than at once, so it can fade out.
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

const EDGE = 12; // px kept clear at the window's edge
const NOTCH = 12; // px, the pointer's width

export function HeaderPanel({
  id,
  label,
  open,
  align = "start",
  width = "w-[22rem]",
  children
}: {
  id: string;
  /** Names the region for assistive tech, the way the trigger names its menu. */
  label: string;
  open: boolean;
  /** Which edge of the label the card lines up with before it is nudged on screen. */
  align?: "start" | "end";
  /** A Tailwind width class; the card never grows past the window. */
  width?: string;
  children: React.ReactNode;
}) {
  const mounted = usePresence(open, 200);
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState({ shift: 0, notch: 28 });

  // Measure and nudge before the browser paints, so the card never jumps.
  useLayoutEffect(() => {
    if (!mounted) return;
    const el = ref.current;
    const anchor = el?.offsetParent as HTMLElement | null;
    if (!el || !anchor) return;

    function measure() {
      if (!el || !anchor) return;
      const vw = document.documentElement.clientWidth;
      const rect = el.getBoundingClientRect();
      const natural = rect.left - place.shift; // where it would sit with no nudge
      const clamped = Math.min(Math.max(natural, EDGE), Math.max(EDGE, vw - EDGE - rect.width));
      const shift = Math.round(clamped - natural);

      const a = anchor.getBoundingClientRect();
      const centre = a.left + a.width / 2;
      const notch = Math.round(Math.min(Math.max(centre - clamped - NOTCH / 2, 18), Math.max(18, rect.width - 18 - NOTCH)));

      setPlace((p) => (p.shift === shift && p.notch === notch ? p : { shift, notch }));
    }

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
    // `place.shift` is read, not a trigger: re-measuring on every nudge would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  if (!mounted) return null;

  return (
    <div
      id={id}
      ref={ref}
      role="group"
      aria-label={label}
      data-header-panel=""
      style={align === "start" ? { left: place.shift } : { right: -place.shift }}
      className={clsx(
        "absolute top-full z-40 max-w-[calc(100vw-1.5rem)]",
        // The strip from the label's bottom edge to the card: bar padding plus the gap.
        "pt-[calc((var(--bar-h)-2.75rem)/2+0.625rem)]",
        width
      )}
    >
      <div
        className={clsx(
          "relative origin-top transition-[opacity,transform] duration-200 ease-editorial motion-reduce:transition-none",
          open ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-1 opacity-0"
        )}
      >
        <span
          aria-hidden="true"
          style={{ left: place.notch }}
          className="absolute -top-[6px] z-10 h-3 w-3 rotate-45 rounded-[2px] border-l border-t border-ink/10 bg-white"
        />
        <div className="panel-lift relative max-h-[calc(100vh-8rem)] overflow-y-auto overscroll-contain rounded-[1.5rem] border border-ink/10 bg-white text-ink">
          {children}
        </div>
      </div>
    </div>
  );
}
