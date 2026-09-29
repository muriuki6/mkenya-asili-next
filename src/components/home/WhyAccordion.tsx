"use client";

import { useState } from "react";
import clsx from "clsx";

type Q = { q: string; a: string; from: string };

/**
 * The six questions. Set as an editorial list rather than a set of pill
 * buttons: the question is the headline, the answer is the body, and the
 * passport section that answers it is the citation.
 */
export default function WhyAccordion({ items }: { items: Q[] }) {
  const [open, setOpen] = useState(0);

  return (
    <div className="border-t border-ink/15">
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <div key={it.q} className="border-b border-ink/15">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`why-panel-${i}`}
                id={`why-button-${i}`}
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="group flex w-full min-h-[56px] items-start justify-between gap-6 py-6 text-left"
              >
                <span className="flex items-baseline gap-4 sm:gap-6">
                  <span
                    aria-hidden="true"
                    className={clsx(
                      "mt-1 font-mono text-[0.6875rem] tabular-nums transition-colors duration-200",
                      isOpen ? "text-moss" : "text-stone-faint"
                    )}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={clsx(
                      "font-display text-[clamp(1.2rem,1.05rem+0.7vw,1.65rem)] leading-tight transition-colors duration-200",
                      isOpen ? "text-moss" : "text-ink group-hover:text-moss"
                    )}
                  >
                    {it.q}
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className="relative mt-2 h-3.5 w-3.5 flex-none"
                >
                  <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-current" />
                  <span
                    className={clsx(
                      "absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-current transition-transform duration-300 ease-editorial",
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
              <div className="overflow-hidden min-h-0">
                <div className="pb-7 pl-[3.1rem] pr-2 sm:pl-[3.6rem]">
                  <p className="max-w-xl text-[1.05rem] leading-relaxed text-ink">{it.a}</p>
                  <p className="mt-3 text-meta text-stone">
                    Answered by the passport&rsquo;s{" "}
                    <span className="text-moss">{it.from}</span> section.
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
