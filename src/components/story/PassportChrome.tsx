"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  IconHome, IconUser, IconSpark, IconHeart, IconGift, IconMap, IconShare, IconBack
} from "./icons";

const TABS = [
  { slug: "", label: "Home", Icon: IconHome },
  { slug: "artisan", label: "Artisan", Icon: IconUser },
  { slug: "culture", label: "Culture", Icon: IconSpark },
  { slug: "impact", label: "Impact", Icon: IconHeart },
  { slug: "rewards", label: "Rewards", Icon: IconGift },
  { slug: "map", label: "Map", Icon: IconMap },
  { slug: "share", label: "Share", Icon: IconShare }
];

export function PassportTopBar({ code }: { code: string }) {
  const pathname = usePathname();
  const base = `/story/${code}`;
  const onHome = pathname === base;
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-2xl items-center px-4">
        <Link
          href={onHome ? "/" : base}
          className="inline-flex min-h-[44px] min-w-[64px] items-center gap-1.5 text-[0.875rem] font-medium text-brand-deep"
        >
          <IconBack className="h-4 w-4" />
          {onHome ? "Website" : "Back"}
        </Link>
        <Link href="/" className="absolute left-1/2 -translate-x-1/2 text-center leading-none" aria-label="Mkenya Asili home">
          <span className="block font-display text-[1.05rem] text-brand-deep">Mkenya Asili</span>
          <span className="mt-1 block font-mono text-[0.5625rem] uppercase tracking-[0.2em] text-ink/55">Carry the culture</span>
        </Link>
      </div>
    </header>
  );
}

export function PassportBottomNav({ code }: { code: string }) {
  const pathname = usePathname();
  const base = `/story/${code}`;
  return (
    <nav
      aria-label="Passport sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-2xl items-stretch justify-between px-1.5 py-1.5">
        {TABS.map(({ slug, label, Icon }) => {
          const href = slug ? `${base}/${slug}` : base;
          const active = pathname === href;
          return (
            <li key={label} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 text-[0.625rem] font-medium transition-colors",
                  active ? "bg-brand/10 text-brand-deep" : "text-ink/60 hover:text-ink"
                )}
              >
                <Icon className="h-[22px] w-[22px]" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
