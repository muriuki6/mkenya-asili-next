"use client";

import clsx from "clsx";
import { createContext, useContext } from "react";

/**
 * Form controls for the settings page, in the house style of the artisan
 * application form: soft 14px corners, a hairline border, a pink focus halo.
 * Same props and names as the shared controls, so every form posts as before.
 */
const control =
  "w-full min-h-[50px] rounded-[14px] border border-ink/15 bg-white px-4 py-2.5 text-base text-ink sm:text-[0.9375rem] " +
  "placeholder:text-stone transition-colors duration-150 hover:border-ink/30 " +
  "focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 " +
  "disabled:cursor-not-allowed disabled:bg-ink/[0.04] disabled:text-stone disabled:hover:border-ink/15";

/** Links a field's hint to whatever control it wraps. */
const DescribedBy = createContext<string | undefined>(undefined);

export function Field({
  label,
  htmlFor,
  hint,
  className,
  children
}: {
  label: string;
  htmlFor: string;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const hintId = hint ? `${htmlFor}-hint` : undefined;
  return (
    <div className={clsx("min-w-0", className)}>
      <label
        htmlFor={htmlFor}
        className="mb-2 block font-mono text-label uppercase tracking-wider text-stone [overflow-wrap:anywhere]"
      >
        {label}
      </label>
      <DescribedBy.Provider value={hintId}>{children}</DescribedBy.Provider>
      {hint && (
        <p id={hintId} className="mt-2 text-meta text-stone [overflow-wrap:anywhere]">
          {hint}
        </p>
      )}
    </div>
  );
}

export function TextInput({ className, ...rest }: React.InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = useContext(DescribedBy);
  return <input aria-describedby={describedBy} className={clsx(control, className)} {...rest} />;
}

export function TextArea({
  className,
  describedBy,
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { describedBy?: string }) {
  const fromField = useContext(DescribedBy);
  return (
    <textarea
      aria-describedby={describedBy ?? fromField}
      className={clsx(control, "min-h-[120px] resize-y py-3 leading-relaxed", className)}
      {...rest}
    />
  );
}

export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  const describedBy = useContext(DescribedBy);
  return (
    <div className="relative">
      <select
        aria-describedby={describedBy}
        className={clsx(control, "cursor-pointer appearance-none pr-11", className)}
        {...rest}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink/70"
      >
        <path d="m6.5 9.5 5.5 5.5 5.5-5.5" />
      </svg>
    </div>
  );
}

/**
 * A checkbox row. The native input stays (screen readers, keyboard, form
 * posting); a red square draws over it.
 */
export function CheckRow({
  name,
  label,
  hint,
  checked
}: {
  name: string;
  label: string;
  hint?: string;
  checked: boolean;
}) {
  return (
    <label className="group relative flex min-h-[44px] cursor-pointer items-start gap-3.5 border-b border-ink/10 py-3 last:border-b-0">
      <input type="checkbox" name={name} defaultChecked={checked} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="mt-px grid h-[22px] w-[22px] flex-none place-items-center rounded-[7px] border-[1.5px] border-ink/45 bg-white text-bone transition-colors group-hover:border-brand peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:ring-4 peer-focus-visible:ring-brand/25 peer-checked:[&>svg]:opacity-100"
      >
        <svg
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="opacity-0 transition-opacity"
        >
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block text-[0.9375rem] font-medium text-ink [overflow-wrap:anywhere]">{label}</span>
        {hint && <span className="mt-0.5 block text-meta text-stone [overflow-wrap:anywhere]">{hint}</span>}
      </span>
    </label>
  );
}
