"use client";

import Link from "next/link";
import clsx from "clsx";

/**
 * Shared furniture for the header's panels.
 *
 * The three panels are the same idea at different lengths, so they are built
 * from the same three parts. The only thing that varies between them is how
 * much they have to say.
 */

/** A column title, set as a classification rather than a heading. */
export function PanelHeading({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h2
      className={clsx(
        "flex items-center gap-2.5 font-mono text-label uppercase tracking-wider text-stone",
        className
      )}
    >
      <span aria-hidden="true" className="inline-block h-1.5 w-1.5 flex-none rounded-full bg-brand-deep" />
      {children}
    </h2>
  );
}

export function PanelLink({
  href,
  onNavigate,
  emphasis,
  quiet,
  className,
  children
}: {
  href: string;
  onNavigate: () => void;
  emphasis?: boolean;
  quiet?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={clsx(
        "group flex items-baseline gap-2 rounded-[3px] py-1.5 transition-colors duration-200",
        emphasis ? "text-ink" : quiet ? "text-stone hover:text-ink" : "text-ink/80 hover:text-ink",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="h-1 w-1 flex-none translate-y-[-2px] scale-0 rounded-full bg-brand transition-transform duration-300 ease-editorial group-hover:scale-100"
      />
      <span className={emphasis ? "font-medium" : ""}>{children}</span>
    </Link>
  );
}

/** The way on. An arrow, not a chevron — it points forward into the section. */
export function ArrowHead({ className }: { className?: string }) {
  return (
    <svg width="13" height="9" viewBox="0 0 13 9" aria-hidden="true" className={clsx("flex-none", className)}>
      <path d="M0 4.5h11M8 1l3.5 3.5L8 8" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

/** A hairline of rule, used to separate one movement of a panel from the next. */
export function PanelRule({ className }: { className?: string }) {
  return <span aria-hidden="true" className={clsx("block h-px w-full bg-ink/12", className)} />;
}
