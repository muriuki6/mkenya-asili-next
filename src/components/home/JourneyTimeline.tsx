"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ArtisanGlyph, CommunityGlyph, PlatformGlyph } from "@/components/home/LedgerGlyphs";
import { CartGlyph, CraftGlyph, LeafGlyph, StationGlyph } from "@/components/home/JourneyGlyphs";

type Step = { title: string; text: string };

/*
 * Each step gets its own mark. Crimson is the default; gold marks
 * the person and Mkenya Asili itself, green marks the impact that returns to the
 * community. A few steps lead somewhere real, and only those show a chevron.
 */
const GOLD = "bg-[#B8892C]";
const GREEN = "bg-[#2F6B3F]";
const CRIMSON = "bg-brand";

const LOOK: Record<string, { bg: string; icon: React.ReactNode; href?: string }> = {
  Community: { bg: CRIMSON, icon: <CommunityGlyph size={32} />, href: "/communities" },
  Artisan: { bg: GOLD, icon: <ArtisanGlyph size={30} /> },
  Craft: { bg: CRIMSON, icon: <CraftGlyph size={30} /> },
  "Community Station": { bg: CRIMSON, icon: <StationGlyph size={28} /> },
  "Mkenya Asili": { bg: GOLD, icon: <PlatformGlyph size={34} />, href: "/shop" },
  Customer: { bg: CRIMSON, icon: <CartGlyph size={30} /> },
  "Community Impact": { bg: GREEN, icon: <LeafGlyph size={30} />, href: "/impact" }
};

/**
 * The steps from community to customer and back. The line fills as the section
 * passes through the viewport — a progress indicator, not an animation for its
 * own sake. Motion is disabled by the global reduced-motion rule.
 */
export default function JourneyTimeline({ steps }: { steps: Step[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    let frame = 0;
    function update() {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const mid = window.innerHeight * 0.62;
      setProgress(Math.min(1, Math.max(0, (mid - r.top) / r.height)));
    }
    function onScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <ol ref={ref} className="relative">
      {/* the track, then the fill that follows the reader down it */}
      <span aria-hidden="true" className="absolute bottom-10 left-[9px] top-10 w-0.5 rounded-full bg-[#B8892C]/35" />
      <span
        aria-hidden="true"
        className="absolute left-[9px] top-10 w-0.5 rounded-full bg-[#B8892C] transition-[height] duration-200 ease-linear"
        style={{ height: `calc((100% - 5rem) * ${progress})` }}
      />

      {steps.map((s, i) => {
        const done = progress > (i + 0.5) / steps.length;
        const look = LOOK[s.title] ?? { bg: CRIMSON, icon: <CommunityGlyph size={30} /> };
        const body = (
          <>
            <span
              aria-hidden="true"
              className={clsx(
                "grid h-[56px] w-[56px] flex-none place-items-center rounded-full text-bone shadow-[0_8px_16px_-8px_rgb(var(--hair-rgb)/0.6)] sm:h-[64px] sm:w-[64px] lg:h-[72px] lg:w-[72px] [&>svg]:h-[56%] [&>svg]:w-[56%]",
                look.bg
              )}
            >
              {look.icon}
            </span>
            <span className="min-w-0 flex-1">
              <b className="block [overflow-wrap:anywhere] font-display text-[1.2rem] font-semibold leading-tight text-ink sm:text-[1.3rem] lg:text-[1.4rem]">
                {s.title}
              </b>
              <span className="mt-1 block [overflow-wrap:anywhere] text-[0.9375rem] leading-snug text-stone">
                {s.text}
              </span>
            </span>
            {look.href && (
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="flex-none text-brand-deep transition-transform duration-200 group-hover/card:translate-x-0.5"
              >
                <path d="m9 5 7 7-7 7" />
              </svg>
            )}
          </>
        );
        const cardClass =
          "group/card flex items-center gap-[14px] rounded-[1.5rem] bg-bone p-[10px] pr-[14px] ring-1 ring-brand/10 shadow-[0_16px_34px_-24px_rgb(var(--hair-rgb)/0.5)] sm:gap-[18px] sm:p-[14px] sm:pr-[18px] lg:gap-[22px] lg:p-[18px] lg:pr-[22px]";

        return (
          <li key={s.title} className="relative grid grid-cols-[20px_minmax(0,1fr)] items-center gap-x-[12px] pb-3.5 last:pb-0 sm:gap-x-[16px] lg:pb-5">
            <span aria-hidden="true" className="relative z-10 grid h-5 w-5 place-items-center">
              <span
                className="absolute inset-0 rounded-full border-2 bg-bone transition-colors duration-500"
                style={{ borderColor: "#B8892C" }}
              />
              <span
                className="h-2 w-2 rounded-full transition-opacity duration-500"
                style={{ background: "#B8892C", opacity: done ? 1 : 0 }}
              />
            </span>
            {look.href ? (
              <Link href={look.href} className={clsx(cardClass, "transition-shadow duration-200 hover:ring-brand/25")}>
                {body}
              </Link>
            ) : (
              <div className={cardClass}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
