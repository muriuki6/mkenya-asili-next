"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { AIcon, type AIconName } from "@/components/account/AccountBits";

const tabs: { href: string; label: string; icon: AIconName }[] = [
  { href: "/account", label: "Overview", icon: "grid" },
  { href: "/account/orders", label: "Orders", icon: "bag" },
  { href: "/account/wishlist", label: "Wishlist", icon: "heart" },
  { href: "/account/notifications", label: "Notifications", icon: "bell" },
  { href: "/account/settings", label: "Settings", icon: "gear" }
];

/** Account sections as pills with icons. The current one is filled red and announced as current. */
export function AccountTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="tab-scroll -mx-4 mb-6 px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2">
        {tabs.map((t) => {
          const active = t.href === "/account" ? pathname === "/account" : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex min-h-11 snap-start items-center gap-2 whitespace-nowrap rounded-full px-4 text-[0.9375rem] font-medium transition-colors sm:px-5",
                  active
                    ? "bg-brand text-white shadow-[0_10px_20px_-12px_rgb(var(--brand-deep-rgb)/0.9)]"
                    : "bg-white text-ink ring-1 ring-ink/10 shadow-[0_8px_18px_-14px_rgb(var(--hair-rgb)/0.5)] hover:text-brand-deep hover:ring-brand/40"
                )}
              >
                <AIcon name={t.icon} size={18} className={active ? "text-white" : "text-brand"} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
