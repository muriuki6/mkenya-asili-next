"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

/** The three documents a passport can open. Underline for the active one, so
 *  state is not carried by a fill alone. */
export default function BraceletTabs({ code }: { code: string }) {
  const pathname = usePathname();
  const base = `/bracelet/${code}`;
  const tabs = [
    { href: base, label: "Passport" },
    { href: `${base}/certificate`, label: "Certificate" },
    { href: `${base}/gift`, label: "Gift story" }
  ];

  return (
    <nav aria-label="Bracelet documents" className="flex-none sm:self-end">
      <ul className="flex flex-wrap gap-x-1 gap-y-2">
        {tabs.map((t) => {
          const active = t.href === base ? pathname === base : pathname.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "relative block px-4 py-2.5 text-[0.875rem] transition-colors duration-200",
                  active ? "text-bone" : "text-bone/55 hover:text-bone"
                )}
              >
                {t.label}
                <span
                  aria-hidden="true"
                  className={clsx(
                    "absolute inset-x-4 -bottom-0.5 h-px origin-left bg-brand transition-transform duration-300 ease-editorial",
                    active ? "scale-x-100" : "scale-x-0"
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
