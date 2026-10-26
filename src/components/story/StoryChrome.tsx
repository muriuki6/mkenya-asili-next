"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { IconHome, IconUser, IconSpark, IconHeart, IconGift, IconMap, IconShare, IconBack } from "./icons";

const TABS = [
  { slug: "", label: "Home", Icon: IconHome },
  { slug: "artisan", label: "Artisan", Icon: IconUser },
  { slug: "culture", label: "Culture", Icon: IconSpark },
  { slug: "impact", label: "Impact", Icon: IconHeart },
  { slug: "rewards", label: "Rewards", Icon: IconGift },
  { slug: "map", label: "Map", Icon: IconMap },
  { slug: "share", label: "Share", Icon: IconShare }
];

/** White bar with Back and the wordmark. The home page has its own red header, so the bar hides there. */
export function StoryTopBar({ code }: { code: string }) {
  const pathname = usePathname();
  const base = `/story/${code}`;
  if (pathname === base) return null;
  return (
    <header className="sticky top-0 z-30 border-b border-gray-100 bg-white">
      <div className="relative mx-auto flex h-11 max-w-3xl items-center px-4">
        <Link href={base} className="inline-flex min-h-[44px] items-center gap-1.5 text-[12px] font-medium text-sp-red">
          <IconBack className="h-3.5 w-3.5" />
          Back
        </Link>
        <Link href="/" className="absolute left-1/2 -translate-x-1/2 text-center leading-none" aria-label="Mkenya Asili website">
          <span className="block font-display text-[13px] font-semibold text-sp-red">Mkenya Asili</span>
          <span className="mt-[3px] block text-[7.5px] font-semibold uppercase tracking-[0.18em] text-amber-600">Carry the culture</span>
        </Link>
      </div>
    </header>
  );
}

export function StoryBottomNav({ code }: { code: string }) {
  const pathname = usePathname();
  const base = `/story/${code}`;
  return (
    <nav
      aria-label="Story sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-100 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-3xl items-stretch justify-between px-1 py-1.5">
        {TABS.map(({ slug, label, Icon }) => {
          const href = slug ? `${base}/${slug}` : base;
          const active = pathname === href;
          return (
            <li key={label} className="flex min-w-0 flex-1 justify-center">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex min-h-[48px] w-full max-w-[84px] flex-col items-center justify-center gap-[3px] rounded-xl px-1 text-[10px] font-medium transition-colors",
                  active ? "bg-red-50 text-sp-red" : "text-gray-500 hover:text-gray-800"
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
