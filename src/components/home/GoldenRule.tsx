"use client";

import { useEffect, useRef, useState } from "react";

const NOT = [
  "No actors pretending to be community members.",
  "No artificial village scenes.",
  "No invented artisan stories.",
  "No fictional cultural narratives.",
  "No misrepresented traditions.",
  "No designs stripped from their context."
];

const YES = [
  "Real people.",
  "Real artisans.",
  "Real craftsmanship.",
  "Real voices.",
  "Real places.",
  "Real stories."
];

/**
 * The brand's own line, drawn. The struck-through column reveals itself once
 * the section has been read for a moment; the positive column then resolves
 * beside it. The whole effect is skipped under reduced motion.
 */
export default function GoldenRule() {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSeen(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="grid gap-10 sm:grid-cols-2 sm:gap-14">
      <div>
        <h3 className="border-b border-bone/20 pb-3 font-mono text-label uppercase tracking-wider text-bone/50">
          What we will not do
        </h3>
        <ul className="mt-5 space-y-2.5">
          {NOT.map((t, i) => (
            <li key={t} className="relative w-fit max-w-full font-display text-[1.15rem] leading-snug text-bone/55">
              {t}
              <span
                aria-hidden="true"
                className="absolute left-0 right-0 top-1/2 h-px origin-left bg-danger transition-transform duration-700 ease-editorial"
                style={{ transform: seen ? "scaleX(1)" : "scaleX(0)", transitionDelay: `${250 + i * 180}ms` }}
              />
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="border-b border-brand/40 pb-3 font-mono text-label uppercase tracking-wider text-brand">
          What we do instead
        </h3>
        <ul className="mt-5 space-y-2.5">
          {YES.map((t, i) => (
            <li
              key={t}
              className="font-display text-[1.35rem] font-medium leading-tight text-bone transition-all duration-700 ease-editorial"
              style={{
                opacity: seen ? 1 : 0.25,
                transform: seen ? "none" : "translateX(-8px)",
                transitionDelay: `${1400 + i * 150}ms`
              }}
            >
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
