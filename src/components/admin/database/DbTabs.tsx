"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

const TABS = [
  { href: "/admin/database", label: "Overview" },
  { href: "/admin/database/explorer", label: "Explorer" },
  { href: "/admin/database/sql", label: "SQL console" },
  { href: "/admin/database/backups", label: "Backups" },
  { href: "/admin/database/activity", label: "Activity" },
  { href: "/admin/database/import-export", label: "Import & export" }
];

export function DbTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Database management sections" className="-mx-1 mt-6 flex gap-2 overflow-x-auto px-1 pb-1">
      {TABS.map((t) => {
        const on = t.href === "/admin/database" ? path === t.href : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className={clsx("admin-pill flex-none", on && "is-on")}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
