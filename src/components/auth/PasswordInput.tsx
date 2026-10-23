"use client";

import { useId, useState } from "react";
import clsx from "clsx";
import { useFieldDescribedBy } from "@/components/ui/Field";

const control =
  "w-full min-h-[48px] rounded-[3px] border border-ink/20 bg-bone pl-3.5 pr-12 py-2 text-[0.9375rem] text-ink " +
  "placeholder:text-stone transition-colors duration-150 hover:border-ink/35 " +
  "focus:border-brand focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** A password field with a show/hide control. Still a plain named input, so the form posts as before. */
export function PasswordInput({
  id,
  name,
  autoComplete,
  minLength,
  placeholder,
  className
}: {
  id: string;
  name: string;
  autoComplete: string;
  minLength?: number;
  placeholder?: string;
  className?: string;
}) {
  const [shown, setShown] = useState(false);
  const labelId = useId();
  const describedBy = useFieldDescribedBy();
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={shown ? "text" : "password"}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-describedby={describedBy}
        className={clsx(control, className)}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-pressed={shown}
        aria-labelledby={labelId}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-[3px] text-stone transition-colors hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand"
      >
        <span id={labelId} className="sr-only">
          {shown ? "Hide password" : "Show password"}
        </span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {shown ? (
            <>
              <path d="M3 3l18 18" />
              <path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c5 0 8.5 4.2 9.5 6-.4.8-1.3 2.1-2.6 3.3M6.6 6.8C4.4 8.2 3 10.2 2.5 12c1 1.8 4.5 6 9.5 6 1.3 0 2.5-.3 3.6-.8" />
              <path d="M9.9 10a3 3 0 0 0 4.1 4.1" />
            </>
          ) : (
            <>
              <path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6s-8.5-4.2-9.5-6z" />
              <circle cx="12" cy="12" r="3" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
