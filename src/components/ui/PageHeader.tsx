import clsx from "clsx";
import { Container } from "./Container";

/**
 * The masthead for interior pages.
 *
 * One component, because eleven hand-built page headers drifting apart is how a
 * site stops feeling like one site. `tone="dark"` is for pages that open on a
 * dark field.
 */
export function PageHeader({
  eyebrow,
  title,
  lede,
  meta,
  actions,
  tone = "light",
  className,
  children
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  /** Monospaced facts — counts, coordinates, identifiers. */
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  tone?: "light" | "dark";
  className?: string;
  /** Rendered under the header, before the page body. */
  children?: React.ReactNode;
}) {
  const dark = tone === "dark";

  return (
    <header className={clsx(dark && "on-dark relative isolate grain bg-ink text-bone", className)}>
      <Container className={clsx(dark ? "pb-14 pt-16 lg:pb-20 lg:pt-24" : "pb-12 pt-12 lg:pb-16 lg:pt-20")}>
        <div className="max-w-3xl">
          {eyebrow && (
            <p className={clsx("flex items-center gap-3", dark ? "eyebrow-inv" : "eyebrow")}>
              <span
                aria-hidden="true"
                className={clsx("h-px w-8", dark ? "bg-brand/60" : "bg-brand/40")}
              />
              {eyebrow}
            </p>
          )}

          <h1
            className={clsx(
              "mt-6 text-display-2",
              dark ? "text-bone" : "text-ink",
              typeof title === "string" && "text-balance"
            )}
          >
            {title}
          </h1>

          {lede && (
            <p className={clsx("lede mt-6 max-w-prose", dark ? "text-bone/70" : "text-stone")}>{lede}</p>
          )}

          {meta && (
            <div
              className={clsx(
                "mt-8 font-mono text-label uppercase tracking-wider",
                dark ? "text-brand-tint" : "text-stone"
              )}
            >
              {meta}
            </div>
          )}

          {actions && <div className="mt-9 flex flex-wrap items-center gap-4">{actions}</div>}
        </div>

        {children}
      </Container>
    </header>
  );
}
