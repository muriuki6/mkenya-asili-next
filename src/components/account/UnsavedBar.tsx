"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Sticky save bar for a settings form.
 *
 * Stays out of the way until something changes, then slides up with the one
 * action that matters. It also stops a refresh or a tab close from silently
 * throwing the changes away. It finds its form by being rendered inside it.
 */
export function UnsavedBar() {
  const anchor = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);
  const submitting = useRef(false);

  useEffect(() => {
    const form = anchor.current?.closest("form");
    if (!form) return;
    const mark = () => setDirty(true);
    const submit = () => { submitting.current = true; };
    const clear = () => setDirty(false);
    form.addEventListener("input", mark);
    form.addEventListener("change", mark);
    form.addEventListener("submit", submit);
    form.addEventListener("reset", clear);
    return () => {
      form.removeEventListener("input", mark);
      form.removeEventListener("change", mark);
      form.removeEventListener("submit", submit);
      form.removeEventListener("reset", clear);
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!submitting.current) { e.preventDefault(); e.returnValue = ""; }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <div ref={anchor}>
      <div
        aria-hidden={!dirty}
        className={`fixed inset-x-0 bottom-[calc(65px+env(safe-area-inset-bottom))] z-30 border-t border-ink/10 bg-white/95 shadow-[0_-12px_30px_-22px_rgb(var(--hair-rgb)/0.55)] backdrop-blur lg:bottom-0 transition-transform duration-300 ease-editorial motion-reduce:transition-none ${dirty ? "translate-y-0" : "translate-y-full"}`}
      >
        <div className="shell flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <p className="text-sm text-stone" role="status">{dirty ? "You have unsaved changes." : ""}</p>
          <div className="flex flex-wrap gap-2">
            <button type="reset" tabIndex={dirty ? 0 : -1} className="min-h-[44px] rounded-full border-2 border-brand bg-white px-5 text-sm font-medium text-brand-deep transition-colors hover:bg-brand-tint/40">
              Discard
            </button>
            <button type="submit" tabIndex={dirty ? 0 : -1} className="min-h-[44px] rounded-full bg-brand px-6 text-sm font-medium text-bone transition-colors hover:bg-brand-deep">
              Save changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
