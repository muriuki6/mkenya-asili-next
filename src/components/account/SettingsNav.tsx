"use client";

import clsx from "clsx";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

export type SettingsNavItem = { id: string; label: string; icon: IconName };

/**
 * The settings side nav. Each item jumps to its section by anchor, and the
 * item for the section being read is marked (pink ground, red bar on the
 * right edge). On a phone it becomes a row of pills that scrolls sideways.
 */
export function SettingsNav({ items }: { items: SettingsNavItem[] }) {
  const [active, setActive] = useState(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const atEnd =
        window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let current = items[0].id;
      if (atEnd) {
        current = items[items.length - 1].id;
      } else {
        for (const it of items) {
          const el = document.getElementById(it.id);
          if (el && el.getBoundingClientRect().top <= 160) current = it.id;
        }
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items]);

  return (
    <nav
      aria-label="Settings sections"
      className="-mx-4 overflow-x-auto px-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:sticky lg:top-32 lg:mx-0 lg:self-start lg:overflow-visible lg:px-0"
    >
      <ul className="flex w-max gap-2 lg:w-auto lg:flex-col lg:gap-0 lg:overflow-hidden lg:rounded-[1.5rem] lg:bg-white lg:py-3 lg:ring-1 lg:ring-brand/10 lg:shadow-[0_30px_70px_-40px_rgb(var(--hair-rgb)/0.55)]">
        {items.map((it) => {
          const on = it.id === active;
          return (
            <li key={it.id} className="flex-none">
              <a
                href={`#${it.id}`}
                aria-current={on ? "location" : undefined}
                onClick={() => setActive(it.id)}
                className={clsx(
                  "relative flex min-h-[44px] items-center gap-3 whitespace-nowrap rounded-full border px-4 py-2 text-[0.9375rem] font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/50",
                  "lg:min-h-[54px] lg:rounded-none lg:border-0 lg:px-6",
                  on
                    ? "border-brand/30 bg-brand-tint/60 text-brand-deep"
                    : "border-brand/15 bg-white text-ink hover:bg-brand-tint/30"
                )}
              >
                <Icon name={it.icon} size={22} strokeWidth={1.7} className="text-brand" />
                {it.label}
                {on && <span aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-1 bg-brand lg:block" />}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
