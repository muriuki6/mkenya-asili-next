"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

/**
 * One footer destination. The page you are on is marked with a small red dot and
 * `aria-current`, so the footer reads as a map with a "you are here".
 */
export default function FooterLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname() ?? "/";
  // "/account" is the Overview, so it should not light up on every account page.
  const active = href === "/account" ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "group gap-2.5 text-[0.9375rem] transition-colors duration-200 hover:text-bone focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
        active ? "font-medium text-bone" : "text-bone/70"
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "h-1.5 w-1.5 flex-none rounded-full transition-colors duration-200",
          active ? "bg-brand" : "bg-bone/25 group-hover:bg-brand/70"
        )}
      />
      <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
    </Link>
  );
}
