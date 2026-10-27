"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const tabs = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/settings", label: "Settings" }
];

/** Account sections. The current one is marked in red and announced as current. */
export function AccountTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Account" className="tab-scroll -mx-4 mb-8 px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-2">
        {tabs.map((t) => {
          const active = t.href === "/account" ? pathname === "/account" : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex min-h-11 snap-start items-center whitespace-nowrap rounded-full px-5 text-sm font-medium transition-colors",
                  active ? "bg-brand text-white shadow-[0_10px_20px_-12px_rgb(168_28_40/0.9)]" : "border border-[rgb(236_221_215)] bg-white text-ink/75 hover:border-brand/50 hover:text-brand-deep"
                )}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
