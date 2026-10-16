"use client";

import Link from "next/link";
import clsx from "clsx";

export type HeaderUser = {
  name: string;
  role: "CUSTOMER" | "ARTISAN" | "ADMIN";
};

const LINKS = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/settings", label: "Settings" }
];

/**
 * The account popover.
 *
 * The name and the sign-out used to sit in the bar as two loose pieces of text,
 * which made the bar's right edge the least designed part of the page. They now
 * live in one place, and the first name is preceded by a disc holding their
 * initial — the same circle as a single bead, so the cluster belongs to the same
 * drawing as the nav above it.
 */
export function AccountMenu({
  user,
  unreadCount,
  onNavigate,
  onSignOut
}: {
  user: HeaderUser;
  unreadCount: number;
  onNavigate: () => void;
  onSignOut: () => void;
}) {
  const roleHref =
    user.role === "ADMIN" ? "/admin" : user.role === "ARTISAN" ? "/artisan/dashboard" : "/account";
  const roleLabel =
    user.role === "ADMIN"
      ? "Admin console"
      : user.role === "ARTISAN"
        ? "Artisan dashboard"
        : "Your account";
  const initial = user.name.trim().charAt(0).toUpperCase() || "·";

  return (
    <div className="shell flex justify-end">
      <div className="panel-lift my-3 w-full max-w-[20rem] border border-ink/12 bg-bone px-5 py-5">
        <Link
          href={roleHref}
          onClick={onNavigate}
          className="group flex items-center gap-3 rounded-[3px]"
        >
          <span
            aria-hidden="true"
            className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand font-mono text-[0.75rem] font-medium text-bone transition-transform duration-300 ease-editorial group-hover:scale-105"
          >
            {initial}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[0.9375rem] font-medium leading-tight text-ink">
              {user.name}
            </span>
            <span className="mt-1 block font-mono text-label uppercase tracking-wider text-brand">
              {roleLabel}
            </span>
          </span>
        </Link>

        <ul className="mt-5 border-t border-ink/12 pt-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={onNavigate}
                className="group flex items-center justify-between gap-4 rounded-[3px] px-2 py-2 transition-colors duration-200 hover:bg-ink/[0.045]"
              >
                <span className="text-[0.9375rem] text-ink/80 transition-colors duration-200 group-hover:text-ink">
                  {l.label}
                </span>
                {l.href === "/account/notifications" && unreadCount > 0 && (
                  <span className="font-mono text-label tabular-nums text-brand-deep">
                    {unreadCount} unread
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-4 border-t border-ink/12 pt-4">
          <button
            type="button"
            onClick={() => {
              onNavigate();
              onSignOut();
            }}
            className="group flex w-full items-center gap-2 rounded-[3px] px-2 py-1.5 font-mono text-label uppercase tracking-wider text-stone transition-colors duration-200 hover:text-ink"
          >
            <span
              aria-hidden="true"
              className={clsx(
                "h-1 w-1 flex-none scale-0 rounded-full bg-ink",
                "transition-transform duration-300 ease-editorial group-hover:scale-100"
              )}
            />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
