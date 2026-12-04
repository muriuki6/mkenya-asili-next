"use client";

import { useId, useState } from "react";
import clsx from "clsx";

/**
 * The order summary on a phone.
 *
 * Everything is in the DOM and in the tab order only while it is open; from
 * `md` the toggle disappears and the content is always shown, so the two-column
 * desktop layout is exactly the summary it always was. The header line repeats
 * the total, which is the one figure a shopper needs before opening anything.
 */
export function SummaryDisclosure({
  title,
  amount,
  children,
  className
}: {
  title: string;
  amount: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={id}
        className="flex min-h-[54px] w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[14px] py-2 border border-ink/12 bg-bone px-5 text-left shadow-[0_18px_40px_-34px_rgb(20_18_15/0.45)] md:hidden"
      >
        <span className="font-mono text-label uppercase tracking-wider text-stone">{title}</span>
        <span className="flex min-w-0 flex-wrap items-center gap-3 font-display text-[1.15rem] tabular-nums text-ink">
          {amount}
          <svg
            aria-hidden="true"
            viewBox="0 0 12 8"
            className={clsx("h-2 w-3 flex-none text-stone transition-transform", open && "rotate-180")}
          >
            <path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="square" />
          </svg>
        </span>
      </button>

      <div id={id} className={clsx("mt-3 md:mt-0 md:block", !open && "hidden")}>
        {children}
      </div>
    </div>
  );
}
