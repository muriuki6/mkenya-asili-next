"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * The slim maroon strip above the header (hidden on phones, where the header
 * needs the room, and on the home page, whose opening screen is left as it was).
 * Claims here are only things the site actually does.
 */
export function AnnouncementBar({ promo }: { promo?: { text: string; href?: string } | null }) {
  if (usePathname() === "/") return null;
  return (
    <div className="fixed inset-x-0 top-0 z-[51] hidden h-8 items-center bg-[#4a1219] text-[#f4e3dc] sm:flex">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-6 px-6 font-mono text-[0.625rem] uppercase tracking-[0.16em] lg:px-10">
        {promo?.text ? (
          <p className="mx-auto truncate text-center">
            {promo.href ? <Link href={promo.href} className="underline-offset-4 hover:underline">{promo.text}</Link> : promo.text}
          </p>
        ) : (<>
        <p className="truncate">Authentic Kenyan crafts <span aria-hidden="true">·</span> Empowering communities <span aria-hidden="true">·</span> Preserving our heritage</p>
        <p className="hidden shrink-0 md:block">Every piece carries a digital passport</p>
        </>)}
      </div>
    </div>
  );
}
