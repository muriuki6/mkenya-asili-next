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

function useTabs(code: string) {
  const pathname = usePathname();
  const base = `/story/${code}`;
  return {
    pathname,
    base,
    tabs: TABS.map((t) => ({ ...t, href: t.slug ? `${base}/${t.slug}` : base }))
  };
}

/**
 * White bar with Back and the wordmark. The home page has its own red header, so
 * the mobile bar hides there — but the desktop section tabs still render, which
 * is what replaces the phone's bottom navigation above `lg`.
 */
export function StoryTopBar({ code }: { code: string }) {
  const { pathname, base, tabs } = useTabs(code);
  const onHome = pathname === base;

  return (
    <header
      className={clsx(
        "sticky top-0 z-30 border-b border-gray-100 bg-white/95 backdrop-blur",
        onHome ? "hidden lg:block" : "block"
      )}
    >
      <div className="relative mx-auto flex h-11 max-w-[780px] items-center px-4 lg:h-12">
        {!onHome && (
          <Link href={base} className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-sp-red">
            <IconBack className="h-3.5 w-3.5" />
            Back
          </Link>
        )}
        <Link
          href="/"
          className={clsx(
            "text-center leading-none",
            onHome ? "lg:static lg:text-left" : "absolute left-1/2 -translate-x-1/2"
          )}
          aria-label="Mkenya Asili website"
        >
          <span className="block font-display text-[13px] font-semibold text-sp-red">Mkenya Asili</span>
          <span className="mt-[3px] block text-xs font-semibold uppercase tracking-[0.18em] text-amber-600">
            Carry the culture
          </span>
        </Link>

        {/* Phone sections live in the bottom bar; from `lg` the same sections
            move to the top, where a desktop reader expects them. */}
        <nav aria-label="Story sections" className="ml-auto hidden min-w-0 lg:block">
          <ul className="flex items-center gap-0.5">
            {tabs.map(({ href, label, Icon }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={clsx(
                      "flex min-h-11 items-center gap-1.5 rounded-[3px] px-2.5 text-xs font-medium transition-colors",
                      active ? "bg-red-50 text-sp-red" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

/** The phone tab bar. Hidden from `lg`, where StoryTopBar carries the sections. */
export function StoryBottomNav({ code }: { code: string }) {
  const { pathname, tabs } = useTabs(code);
  return (
    <nav
      aria-label="Story sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-100 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto flex max-w-3xl items-stretch justify-between px-1 py-1.5">
        {tabs.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <li key={href} className="flex min-w-0 flex-1 justify-center">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex min-h-[48px] w-full max-w-[84px] flex-col items-center justify-center gap-[3px] rounded-xl px-1 text-xs font-medium transition-colors",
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
