import type { ReactNode } from "react";

export function PageTitle({ eyebrow, title, lede }: { eyebrow: string; title: string; lede?: string }) {
  return (
    <header className="pp-rise px-1 pt-1 text-center">
      <p className="pp-eyebrow">{eyebrow}</p>
      <h1 className="mt-2 font-display text-[1.9rem] leading-tight text-brand-deep">{title}</h1>
      {lede && <p className="mx-auto mt-2 max-w-md text-[0.9375rem] leading-relaxed text-ink/65">{lede}</p>}
    </header>
  );
}

export function Card({ title, children, tone }: { title?: string; children: ReactNode; tone?: "gold" }) {
  return (
    <section className={`pp-card p-5 ${tone === "gold" ? "pp-gold-bg" : ""}`}>
      {title && <h2 className="font-display text-[1.3rem] text-brand-deep">{title}</h2>}
      <div className={title ? "mt-3" : ""}>{children}</div>
    </section>
  );
}

export function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="pp-card p-4 text-center">
      <p className="font-display text-[1.6rem] leading-none text-ink">{value}</p>
      <p className="mt-2 text-[0.75rem] text-ink/60">{label}</p>
    </div>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <p className="whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink/80">{children}</p>;
}
