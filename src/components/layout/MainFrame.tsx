"use client";

import { usePathname } from "next/navigation";
import clsx from "clsx";

/**
 * The header sits in the page's flow (a sticky block), so no route has to
 * reserve space for it. The one exception runs the other way: the home hero is
 * meant to run underneath the transparent bar, so on `/` the page is pulled up by
 * the bar's height, from `lg` up. Below `lg` the landing page is a light page under a
 * solid white bar, so nothing is pulled up. `--bar-h` is the same value the bar itself uses.
 *
 * Kept as a client component for one reason: the server layout has no access to
 * the current route, and this is the smallest possible place to read it.
 */
export function MainFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const overlaysHeader = pathname === "/";

  return (
    <main id="main" className={clsx("flex-1", overlaysHeader && "lg:-mt-[var(--bar-h)]")}>
      {children}
    </main>
  );
}
