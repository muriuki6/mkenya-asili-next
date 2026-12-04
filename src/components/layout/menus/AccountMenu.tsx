"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { AIcon, type AIconName } from "@/components/account/AccountBits";

export type HeaderUser = {
  name: string;
  role: "CUSTOMER" | "ARTISAN" | "ADMIN";
  avatarSrc?: string | null;
};

const LINKS: { href: string; label: string; icon: AIconName }[] = [
  { href: "/account", label: "Overview", icon: "grid" },
  { href: "/account/orders", label: "Orders", icon: "bag" },
  { href: "/account/wishlist", label: "Wishlist", icon: "heart" },
  { href: "/account/notifications", label: "Notifications", icon: "bell" },
  { href: "/account/settings", label: "Settings", icon: "gear" }
];

/**
 * The account popover.
 *
 * The person first: their initial in a red disc (or their photograph), their
 * name, and where their role leads (the account, the artisan dashboard, the admin
 * console). Then the five account pages, each with its own icon, the page you are
 * on tinted, and the unread count on Notifications. Sign out is its own pill at
 * the foot. Every link and the sign-out are the same ones the account area has
 * always had.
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
  const pathname = usePathname();
  const roleHref =
    user.role === "ADMIN" ? "/admin" : user.role === "ARTISAN" ? "/artisan/dashboard" : "/account";
  const roleLabel =
    user.role === "ADMIN"
      ? "Admin console"
      : user.role === "ARTISAN"
        ? "Artisan dashboard"
        : "Your account";
  return (
    <div className="p-4">
      <Link href={roleHref} onClick={onNavigate} className="group flex items-center gap-3.5 rounded-2xl px-1 py-1">
        <UserAvatar
          name={user.name}
          src={user.avatarSrc}
          className="h-14 w-14 transition-transform duration-300 ease-editorial group-hover:scale-105"
          initialsClassName="text-[1.25rem]"
        />
        <span className="min-w-0">
          <span className="block truncate font-display text-[1.125rem] font-semibold leading-tight text-ink">{user.name}</span>
          <span className="mt-1 block font-mono text-[0.75rem] uppercase tracking-[0.18em] text-brand">{roleLabel}</span>
        </span>
      </Link>

      <ul className="mt-3 border-t border-ink/10 pt-2">
        {LINKS.map((l) => {
          const current = pathname === l.href;
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={onNavigate}
                aria-current={current ? "page" : undefined}
                className={clsx(
                  "group flex min-h-[2.875rem] items-center gap-3.5 rounded-xl px-3 py-2 transition-colors duration-150 hover:bg-brand-tint/60 focus-visible:bg-brand-tint/60",
                  current && "bg-brand-tint/60"
                )}
              >
                <AIcon name={l.icon} size={21} className="flex-none text-ink" />
                <span className="min-w-0 flex-1 truncate text-[1rem] text-ink">{l.label}</span>
                {l.href === "/account/notifications" && unreadCount > 0 && (
                  <span
                    aria-label={`${unreadCount} unread`}
                    className="grid h-5 min-w-5 flex-none place-items-center rounded-full bg-brand px-1.5 font-mono text-[0.6875rem] font-medium leading-none tabular-nums text-bone"
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
                <AIcon name="chevron" size={16} className="flex-none text-ink/70 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-2 border-t border-ink/10 pt-3">
        <button
          type="button"
          onClick={() => {
            onNavigate();
            onSignOut();
          }}
          className="flex min-h-[2.875rem] w-full items-center justify-center gap-2.5 rounded-full bg-brand-tint/60 px-5 text-[1rem] font-semibold text-brand-deep transition-colors hover:bg-brand-tint"
        >
          <AIcon name="logout" size={20} className="text-brand-deep" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
