"use client";

import { useState } from "react";
import clsx from "clsx";

type Q = { q: string; a: string; from: string };

/**
 * The six questions, as numbered cards. The question is the headline, the
 * answer is the body, and the passport section that answers it is the
 * citation. One card is open at a time; the open card can be closed again.
 */
export default function WhyAccordion({ items }: { items: Q[] }) {
  const [open, setOpen] = useState(0);

  return (
    <div className="space-y-3 sm:space-y-4">
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <div
            key={it.q}
            className={clsx(
              "rounded-[1.5rem] bg-bone ring-1 transition-shadow duration-300",
              isOpen
                ? "ring-brand/15 shadow-[0_26px_50px_-30px_rgb(var(--hair-rgb)/0.5)]"
                : "ring-brand/10 shadow-[0_14px_30px_-22px_rgb(var(--hair-rgb)/0.4)]"
            )}
          >
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`why-panel-${i}`}
                id={`why-button-${i}`}
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="group flex w-full min-h-[64px] items-center gap-4 rounded-[1.5rem] px-4 py-3.5 text-left sm:gap-5 sm:px-6"
              >
                <span
                  aria-hidden="true"
                  className={clsx(
                    "grid flex-none place-items-center rounded-full bg-brand font-display font-semibold lining-nums tabular-nums text-bone transition-all duration-300",
                    isOpen ? "h-11 w-11 text-[0.95rem]" : "h-10 w-10 text-[0.9rem]"
                  )}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={clsx(
                    "min-w-0 flex-1 [overflow-wrap:anywhere] font-display text-[clamp(1.1rem,1rem+0.55vw,1.4rem)] font-semibold leading-tight transition-colors duration-200",
                    isOpen ? "text-brand-deep" : "text-ink group-hover:text-brand-deep"
                  )}
                >
                  {it.q}
                </span>
                <span aria-hidden="true" className="relative h-4 w-4 flex-none text-brand-deep">
                  <span className="absolute left-0 top-1/2 h-0.5 w-full -translate-y-1/2 rounded-full bg-current" />
                  <span
                    className={clsx(
                      "absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 rounded-full bg-current transition-transform duration-300 ease-editorial",
                      isOpen ? "scale-y-0" : "scale-y-100"
                    )}
                  />
                </span>
              </button>
            </h3>

            <div
              id={`why-panel-${i}`}
              role="region"
              aria-labelledby={`why-button-${i}`}
              className={clsx(
                "grid transition-[grid-template-rows] duration-[420ms] ease-editorial",
                isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="mx-4 border-t border-brand/20 pb-6 pl-1 pt-5 sm:mx-6 sm:pl-[4.1rem]">
                  <p className="max-w-xl text-[1.0625rem] leading-relaxed text-ink">{it.a}</p>
                  <p className="mt-3 text-meta italic text-stone">
                    Answered by the passport&rsquo;s{" "}
                    <span className="font-medium not-italic text-brand-deep">{it.from}</span> section.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
