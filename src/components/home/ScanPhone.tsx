"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { BraceletEngine } from "@/lib/bracelet/engine";

/**
 * A phone reading the tag.
 *
 * The gesture is the whole point of the object, so it is shown rather than
 * described: a phone comes down onto the plate, holds while it reads, then
 * lifts away with the passport open behind it.
 *
 * It is anchored to the plate by projecting the plate's world position into
 * the canvas every frame while the read is playing, so the phone lands on the
 * metal wherever the band happens to be turned — and is the size the plate is
 * on screen. Purely decorative: the real passport is in the page, and the
 * visitor can open it from the keyboard at any time.
 */
export default function ScanPhone({
  active,
  engine
}: {
  active: boolean;
  engine: RefObject<BraceletEngine | null>;
}) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const el = layer.current;
    if (!el) return;
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      // Tracking at 60fps costs one matrix multiply; 30 is already too smooth
      // to see, and leaves the main loop the machine.
      if (t - last < 32) return;
      last = t;
      const rect = engine.current?.tagScreen();
      if (!rect?.visible) return;
      const w = Math.min(178, Math.max(76, rect.w * 1.75));
      el.style.transform = `translate3d(${rect.x}px, ${rect.y}px, 0)`;
      el.style.setProperty("--phone-w", `${w.toFixed(1)}px`);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, engine]);

  if (!active) return null;

  return (
    <div ref={layer} className="scanphone-layer" aria-hidden="true">
      <div className="scanphone">
        <svg className="scanphone-svg" viewBox="0 0 90 170">
          <rect
            x="2"
            y="2"
            width="86"
            height="166"
            rx="15"
            fill="#0d0a09"
            stroke="#4a3d33"
            strokeWidth="2"
          />
          <rect className="scanphone-screen" x="9" y="11" width="72" height="148" rx="9" />
          <rect x="34" y="15" width="22" height="4" rx="2" fill="#0d0a09" />
          <g className="scanphone-ui">
            <rect x="17" y="34" width="56" height="8" rx="4" fill="#E5B95A" />
            <rect x="17" y="50" width="36" height="5" rx="2.5" fill="#F6EEDC" opacity=".55" />
            <rect x="17" y="64" width="56" height="44" rx="6" fill="#F6EEDC" opacity=".14" />
            <rect x="17" y="120" width="56" height="5" rx="2.5" fill="#F6EEDC" opacity=".4" />
            <rect x="17" y="130" width="44" height="5" rx="2.5" fill="#F6EEDC" opacity=".26" />
          </g>
        </svg>
      </div>
      <span className="scanphone-read">Reading tag</span>
    </div>
  );
}
