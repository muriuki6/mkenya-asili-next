"use client";

import Link from "next/link";
import clsx from "clsx";
import type { NavLink } from "@/lib/nav";
import { Icon } from "@/components/ui/Icon";

/**
 * One entry in the primary navigation.
 *
 * Two controls when the entry has a panel: the label, which is always a real
 * link to its section, and a small chevron button that opens the panel. Keeping
 * them separate is what lets a keyboard or a screen reader open the menu
 * without leaving the page, while the label still goes where it says.
 *
 * The current section (or the open panel) is marked with a 2px underline, and
 * `aria-current="page"` for assistive tech. There is no other decoration.
 */
export function NavLinkItem({
  item,
  active,
  open,
  tone = "light",
  panelId,
  onToggle,
  onLinkClick,
  chevronRef
}: {
  item: NavLink;
  active: boolean;
  /** True when this item's panel is on screen. */
  open: boolean;
  tone?: "light" | "dark";
  panelId?: string;
  onToggle?: () => void;
  onLinkClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  chevronRef?: (el: HTMLButtonElement | null) => void;
}) {
  const dark = tone === "dark";
  const lit = active || open;

  return (
    <div className="group relative flex items-center">
      <Link
        href={item.href}
        data-nav-link=""
        aria-current={active ? "page" : undefined}
        onClick={onLinkClick}
        className={clsx(
          "relative flex h-11 items-center gap-1.5 whitespace-nowrap text-[0.875rem] xl:text-[0.9375rem]",
          panelId ? "pl-2 pr-0 xl:pl-3 xl:pr-0.5" : "px-2 xl:px-3",
          "transition-colors duration-200 ease-editorial",
          dark ? (lit ? "text-bone" : "text-bone/80 hover:text-bone") : lit ? "text-ink" : "text-ink/85 hover:text-ink"
        )}
      >
        {item.accent === "circle" && <CircleRing dark={dark} />}
        {item.label}
      </Link>

      {panelId && (
        <button
          type="button"
          ref={chevronRef}
          data-nav-chevron=""
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`${open ? "Close" : "Open"} the ${item.label.replace(/^the\s+/i, "")} menu`}
          className={clsx(
            "grid h-11 w-6 place-items-center rounded-[3px] transition-colors duration-200 xl:w-7",
            dark ? "text-bone/70 hover:text-bone" : "text-ink/55 hover:text-ink"
          )}
        >
          <Icon
            name="chevronDown"
            size={14}
            strokeWidth={1.8}
            className={clsx("transition-transform duration-200 ease-editorial", open && "rotate-180")}
          />
        </button>
      )}

      <span
        aria-hidden="true"
        className={clsx(
          "pointer-events-none absolute inset-x-2 bottom-1.5 h-0.5 origin-left rounded-full xl:inset-x-3",
          "transition-transform duration-300 ease-editorial",
          dark ? "bg-brand-tint" : "bg-brand",
          lit ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
        )}
      />
    </div>
  );
}

/** Asili Circle: a small dashed ring beside the name; it marks a membership, not a section. */
function CircleRing({ dark }: { dark: boolean }) {
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 10 10"
      aria-hidden="true"
      className={clsx("flex-none opacity-70", dark ? "text-brand-tint" : "text-brand-deep")}
    >
      <circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" strokeWidth="1.15" strokeDasharray="2.4 2.4" />
      <circle cx="5" cy="5" r="1.05" fill="currentColor" />
    </svg>
  );
}
