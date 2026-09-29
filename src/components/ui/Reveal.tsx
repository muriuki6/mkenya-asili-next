"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

/**
 * A single, restrained scroll reveal.
 *
 * Deliberate behaviour: the element is *not* hidden on the server, and the
 * observer only arms itself while the element is still below the fold. So
 * nothing the visitor is already looking at can ever flash, layout is stable
 * without JavaScript, and `prefers-reduced-motion` (handled in globals.css)
 * neutralises the motion.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div"
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li" | "section" | "article" | "header";
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"idle" | "armed" | "shown">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    // Already on screen? Leave it completely alone.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) return;

    setState("armed");

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as never}
      data-state={state === "idle" ? undefined : state}
      style={state !== "idle" ? { transitionDelay: `${delay}ms` } : undefined}
      className={clsx(
        "transition-[opacity,transform] duration-[750ms] ease-editorial motion-reduce:transition-none",
        state === "armed" && "translate-y-3 opacity-0",
        className
      )}
    >
      {children}
    </Tag>
  );
}
