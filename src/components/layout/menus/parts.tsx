"use client";

import Link from "next/link";
import clsx from "clsx";

/**
 * Shared furniture for the header's dropdowns.
 *
 * The dropdowns are small cards that hang under the label that opened them, so
 * they are built from the same few parts: a row (a title with one line under it),
 * a chip (a short destination), and a quiet label that names a group.
 *
 * Every target is at least 36px tall with a pointer, and 44px on a touch screen
 * (a tablet in landscape still gets these menus).
 */

/** A bead: the mark in front of a row. It fills when the row is hovered or focused. */
function Bead() {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        "grid h-9 w-9 flex-none place-items-center rounded-full bg-bone-dim ring-1 ring-ink/10",
        "transition-colors duration-150 group-hover:bg-bone group-hover:ring-brand/35 group-focus-visible:ring-brand/60"
      )}
    >
      <span className="h-2.5 w-2.5 rounded-full bg-[radial-gradient(circle_at_34%_30%,#e8606c,rgb(var(--brand-rgb))_55%,rgb(var(--brand-deep-rgb)))] shadow-[0_1px_2px_rgb(var(--brand-deep-rgb)/0.4)]" />
    </span>
  );
}

/** A destination with a line of explanation under it. */
export function MenuRow({
  href,
  title,
  hint,
  onNavigate
}: {
  href: string;
  title: string;
  hint?: string;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors duration-150 hover:bg-brand-tint/40 focus-visible:bg-brand-tint/40"
    >
      <Bead />
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-medium leading-tight text-ink">{title}</span>
        {hint && <span className="mt-0.5 block text-[0.8125rem] leading-snug text-stone">{hint}</span>}
      </span>
      <ArrowHead className="text-transparent transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-brand group-focus-visible:text-brand" />
    </Link>
  );
}

/** A short destination, set as a pill. */
export function MenuChip({
  href,
  onNavigate,
  children
}: {
  href: string;
  onNavigate: () => void;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={clsx(
        "inline-flex min-h-9 items-center rounded-full border border-ink/15 bg-bone px-3.5 text-[0.875rem] text-ink/85",
        "transition-colors duration-150 hover:border-brand/50 hover:bg-brand-tint/40 hover:text-ink focus-visible:border-brand/60",
        "[@media(pointer:coarse)]:min-h-11"
      )}
    >
      {children}
    </Link>
  );
}

/** The name of a group inside a dropdown. */
export function GroupLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h2
      className={clsx(
        "px-2.5 pb-2 pt-4 font-mono text-[0.75rem] uppercase tracking-wider text-stone first:pt-2",
        className
      )}
    >
      {children}
    </h2>
  );
}

/** The way on. An arrow, not a chevron: it points forward into the section. */
export function ArrowHead({ className }: { className?: string }) {
  return (
    <svg width="13" height="9" viewBox="0 0 13 9" aria-hidden="true" className={clsx("flex-none", className)}>
      <path d="M0 4.5h11M8 1l3.5 3.5L8 8" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
