"use client";

import clsx from "clsx";
import { createContext, useContext } from "react";

const control =
  "w-full min-h-[46px] rounded-[10px] border border-ink/20 bg-white px-3.5 py-2 text-base text-ink sm:text-[0.9375rem] " +
  "placeholder:text-stone transition-colors duration-150 hover:border-ink/35 " +
  "focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 focus-visible:outline-none " +
  "disabled:cursor-not-allowed disabled:bg-bone-dim disabled:text-stone";

/** Lets <Field> wire hint/error ids to whatever control it wraps, without every
 *  call site having to thread them through by hand. */
const DescribedBy = createContext<string | undefined>(undefined);

/** For custom controls that live inside a <Field> and need its hint/error ids. */
export function useFieldDescribedBy() {
  return useContext(DescribedBy);
}

function useDescribedBy(explicit?: string) {
  const fromField = useContext(DescribedBy);
  return explicit ?? fromField;
}

export function Label({
  htmlFor,
  children,
  className
}: {
  htmlFor: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={clsx("mb-1.5 block font-mono text-label uppercase tracking-wider text-stone", className)}
    >
      {children}
    </label>
  );
}

export function FieldError({ children, id }: { children?: React.ReactNode; id?: string }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 text-meta text-danger">
      {children}
    </p>
  );
}

type ControlProps = { error?: boolean; describedBy?: string };

export function TextInput({
  className,
  error,
  describedBy,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & ControlProps) {
  const ids = useDescribedBy(describedBy);
  return (
    <input
      aria-invalid={error || undefined}
      aria-describedby={ids}
      className={clsx(control, error && "border-danger", className)}
      {...rest}
    />
  );
}

export function TextArea({
  className,
  error,
  describedBy,
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & ControlProps) {
  const ids = useDescribedBy(describedBy);
  return (
    <textarea
      aria-invalid={error || undefined}
      aria-describedby={ids}
      className={clsx(control, "min-h-[130px] py-3 leading-relaxed", error && "border-danger", className)}
      {...rest}
    />
  );
}

export function Select({
  className,
  error,
  describedBy,
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & ControlProps) {
  const ids = useDescribedBy(describedBy);
  return (
    <div className="relative">
      <select
        aria-invalid={error || undefined}
        aria-describedby={ids}
        className={clsx(control, "appearance-none pr-10", error && "border-danger", className)}
        {...rest}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 12 8"
        className="pointer-events-none absolute right-3.5 top-1/2 h-2 w-3 -translate-y-1/2 text-stone"
      >
        <path
          d="M1 1.5 6 6.5 11 1.5"
          stroke="currentColor"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="square"
        />
      </svg>
    </div>
  );
}

/** Label + control + hint/error, with the description ids already linked. */
export function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const hintId = hint ? `${htmlFor}-hint` : undefined;
  const errId = error ? `${htmlFor}-error` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      <DescribedBy.Provider value={describedBy}>{children}</DescribedBy.Provider>
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-meta text-stone">
          {hint}
        </p>
      )}
      <FieldError id={errId}>{error}</FieldError>
    </div>
  );
}
