"use client";

import { usePathname } from "next/navigation";
import clsx from "clsx";

/**
 * The header is fixed, so every route except the home page has to reserve its
 * height. The home hero runs underneath it on purpose.
 *
 * Kept as a client component for one reason: the server layout has no access to
 * the current route, and this is the smallest possible place to read it.
 */
export function MainFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const overlaysHeader = pathname === "/";

  return (
    <main
      id="main"
      className={clsx("flex-1", !overlaysHeader && "pt-[64px] sm:pt-[96px] lg:pt-[108px]")}
    >
      {children}
    </main>
  );
}
