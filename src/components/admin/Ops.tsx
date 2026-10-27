import type { ReactNode } from "react";

export const inputCls = "mt-1.5 block min-h-11 w-full rounded-[10px] border border-ink/20 bg-white px-3.5 text-base text-ink focus:border-brand-deep focus:outline-none sm:text-[0.95rem]";
export const btnCls = "inline-flex min-h-11 items-center justify-center rounded-full bg-brand-deep px-5 text-sm font-semibold text-bone hover:bg-brand";
export const btnGhost = "inline-flex min-h-11 items-center justify-center rounded-full border border-ink/25 px-4 text-sm font-semibold text-ink hover:bg-bone-dim";

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header>
      <p className="font-mono text-label uppercase tracking-wider text-stone">{eyebrow}</p>
      <h1 className="mt-3 font-display text-4xl text-ink">{title}</h1>
      {children && <p className="mt-3 max-w-2xl text-stone">{children}</p>}
    </header>
  );
}

export function Notice({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  return (
    <p role="status" className={`mt-6 max-w-2xl rounded-xl border px-4 py-3 text-sm ${error ? "border-danger/40 bg-danger/5 text-danger" : "border-success/40 bg-success/5 text-ink"}`}>
      {error ?? success}
    </p>
  );
}

export function L({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-stone">{hint}</span>}
    </label>
  );
}

export const card = "rounded-2xl border border-ink/12 bg-white p-5 shadow-sm";
