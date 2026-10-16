"use client";

import { useEffect, useRef, useState } from "react";

type Step = { title: string; text: string };

/**
 * Ten steps from community to customer and back. The line fills as the section
 * passes through the viewport — a progress indicator, not an animation for its
 * own sake. Motion is disabled by the global reduced-motion rule.
 */
export default function JourneyTimeline({ steps }: { steps: Step[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    let frame = 0;
    function update() {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const mid = window.innerHeight * 0.62;
      setProgress(Math.min(1, Math.max(0, (mid - r.top) / r.height)));
    }
    function onScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <ol ref={ref} className="relative">
      {/* the track */}
      <span aria-hidden="true" className="absolute left-[9px] top-3 bottom-3 w-px bg-bone/20" />
      {/* the fill */}
      <span
        aria-hidden="true"
        className="absolute left-[9px] top-3 w-px bg-gradient-to-b from-brand to-brand-tint transition-[height] duration-200 ease-linear"
        style={{ height: `calc((100% - 1.5rem) * ${progress})` }}
      />

      {steps.map((s, i) => {
        const done = progress > (i + 0.5) / steps.length;
        return (
          <li key={s.title} className="relative grid grid-cols-[20px_1fr] gap-x-5 pb-9 last:pb-0">
            <span
              aria-hidden="true"
              className="relative z-10 mt-[0.35rem] grid h-[19px] w-[19px] place-items-center"
            >
              <span
                className="absolute inset-0 rounded-full border transition-colors duration-500"
                style={{ borderColor: done ? "rgb(var(--brand-rgb))" : "rgb(var(--bone-rgb) / 0.28)" }}
              />
              <span
                className="h-[5px] w-[5px] rounded-full transition-colors duration-500"
                style={{ background: done ? "rgb(var(--brand-rgb))" : "rgb(var(--bone-rgb) / 0.3)" }}
              />
            </span>

            <div className="min-w-0">
              <div className="flex items-baseline gap-3">
                <span
                  aria-hidden="true"
                  className="font-mono text-[0.625rem] tabular-nums text-brand-tint"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3
                  className="font-display text-[1.25rem] leading-tight text-bone transition-opacity duration-500"
                  style={{ opacity: done ? 1 : 0.55 }}
                >
                  {s.title}
                </h3>
              </div>
              <p
                className="mt-1.5 max-w-md text-[0.9375rem] leading-relaxed text-bone/60 transition-opacity duration-500"
                style={{ opacity: done ? 1 : 0.45 }}
              >
                {s.text}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
