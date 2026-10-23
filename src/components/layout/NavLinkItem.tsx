"use client";

import Link from "next/link";
import clsx from "clsx";
import type { NavLink } from "@/lib/nav";

/**
 * One entry in the primary navigation.
 *
 * There is a single interaction system, applied identically to all five items,
 * because a nav that animates five different ways is five animations instead of
 * one idea:
 *
 *   at rest   the label sits at full contrast-neutral, with nothing under it
 *   on hover  a solid hairline draws out from the left, and a single lead bead
 *             fades up at the line's origin
 *   on page   the hairline is replaced by a strand of beads, full width, with
 *             the lead bead seated at its head
 *
 * The change from solid to stranded is the whole idea. The solid line is a
 * thread; the beaded one is a bracelet, and it is reserved for the section you
 * are actually standing in. The lead bead at the left is the clasp.
 *
 * Two entries carry a mark of their own. Asili Circle is a membership rather
 * than a section, so it keeps a small ring permanently beside its name that
 * turns slowly on hover. Passports is a document, so its booklet glyph stays
 * out of the resting header and arrives on hover. Both are inside the same
 * system and neither shouts.
 */
export function NavLinkItem({
  item,
  active,
  open,
  tone = "light",
  panelId
}: {
  item: NavLink;
  active: boolean;
  /** True when this item's panel is on screen. */
  open: boolean;
  tone?: "light" | "dark";
  panelId?: string;
}) {
  const dark = tone === "dark";
  const lit = active || open;

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      {...(panelId ? { "aria-expanded": open, "aria-controls": panelId } : {})}
      data-state={lit ? "active" : "idle"}
      className={clsx(
        "group relative flex h-9 items-center gap-1.5 px-3 text-[0.875rem]",
        "transition-colors duration-300 ease-editorial",
        dark
          ? lit
            ? "text-bone"
            : "text-bone/70 hover:text-bone"
          : lit
            ? "text-brand-deep"
            : "text-stone hover:text-ink"
      )}
    >
      {item.accent === "circle" && <CircleRing dark={dark} />}
      {item.accent === "passport" && <BookletGlyph />}

      <span className="transition-transform duration-300 ease-editorial group-hover:-translate-y-px">
        {item.label}
      </span>

      {panelId && (
        <svg
          width="8"
          height="8"
          viewBox="0 0 8 8"
          aria-hidden="true"
          className={clsx(
            "flex-none -ml-0.5 transition-transform duration-300 ease-editorial",
            dark ? "text-bone/50" : "text-stone",
            open ? "rotate-180" : "rotate-0"
          )}
        >
          <path d="M1 2.5 4 5.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      )}

      <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 bottom-[3px] h-[3px]">
        {/* the thread, drawn out on hover */}
        <span
          className={clsx(
            "absolute inset-x-0 top-1/2 h-px -translate-y-1/2 origin-left scale-x-0 bg-current",
            "transition-transform duration-[420ms] ease-editorial",
            "group-hover:scale-x-100 group-data-[state=active]:scale-x-0"
          )}
        />
        {/* the strand, for the section you are in */}
        <span
          className={clsx(
            "bead-rule absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 origin-left scale-x-0",
            "transition-transform duration-[520ms] ease-editorial",
            "group-data-[state=active]:scale-x-100"
          )}
        />
        {/* the clasp, at the head of whichever one is showing */}
        <span
          className={clsx(
            "absolute left-0 top-1/2 h-[4px] w-[4px] -translate-y-1/2 scale-0 rounded-full bg-current opacity-0",
            "transition-[opacity,transform] duration-[420ms] ease-editorial",
            "group-hover:scale-100 group-hover:opacity-100",
            "group-data-[state=active]:scale-100 group-data-[state=active]:opacity-100"
          )}
        />
      </span>
    </Link>
  );
}

/** Asili Circle: a small ring, permanently beside the name, that turns on hover. */
function CircleRing({ dark }: { dark: boolean }) {
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 10 10"
      aria-hidden="true"
      className={clsx(
        "flex-none origin-center opacity-50",
        "transition-[opacity,transform] duration-[1200ms] ease-editorial",
        "group-hover:rotate-90 group-hover:opacity-100",
        dark ? "text-brand" : "text-brand-deep"
      )}
    >
      <circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" strokeWidth="1.15" strokeDasharray="2.4 2.4" />
      <circle cx="5" cy="5" r="1.05" fill="currentColor" />
    </svg>
  );
}

/** Passports: a booklet, held back until the label is approached. */
function BookletGlyph() {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 12 12"
      aria-hidden="true"
      className={clsx(
        "flex-none -translate-x-0.5 opacity-0",
        "transition-[opacity,transform] duration-300 ease-editorial",
        "group-hover:translate-x-0 group-hover:opacity-50",
        "group-data-[state=active]:translate-x-0 group-data-[state=active]:opacity-50"
      )}
    >
      <rect x="0.9" y="2.1" width="10.2" height="7.8" rx="0.7" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M8.5 2.1v7.8" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="4.6" cy="4.5" r="0.9" fill="currentColor" />
    </svg>
  );
}
