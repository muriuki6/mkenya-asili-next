"use client";

import Link from "next/link";
import { AIcon } from "@/components/account/AccountBits";
import { formatUSD } from "@/lib/money";
import type { HeaderImpact } from "@/lib/header-data";

/**
 * The Impact dropdown.
 *
 * Four figures, the ledger split, three ways on, one line. Every figure comes from
 * the same `getImpactSummary` query the Impact page renders (makers, communities,
 * pieces sold) or from the communities table (distinct counties); none is written
 * by hand. The ledger split is drawn the way the rest of the platform draws a
 * bracelet: a strand of beads, each colour run as long as that bucket's share, so
 * the strand and the numbers cannot disagree.
 */
export function ImpactMenu({ impact, onNavigate }: { impact: HeaderImpact; open?: boolean; onNavigate: () => void }) {
  const total = impact.totalUSD;
  const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);

  const split = [
    { key: "Makers", share: pct(impact.artisanUSD), bead: "rgb(var(--brand-deep-rgb))", tint: "rgb(var(--brand-rgb) / 0.16)" },
    { key: "Platform", share: pct(impact.platformUSD), bead: "rgb(var(--stone-rgb))", tint: "rgb(var(--stone-rgb) / 0.14)" },
    { key: "Community", share: pct(impact.communityUSD), bead: "rgb(var(--brand-rgb))", tint: "rgb(var(--brand-rgb) / 0.16)" }
  ].filter((r) => r.share > 0);

  const stats = [
    { src: "/img/ref/menu-people.webp", w: 44, h: 34, v: impact.makers, k: "Artisans Supported" },
    { src: "/img/ref/menu-houses.webp", w: 46, h: 37, v: impact.communities, k: "Communities" },
    { src: "/img/ref/menu-globe.webp", w: 43, h: 40, v: impact.counties, k: "Kenyan Counties" },
    { src: "/img/ref/menu-heart.webp", w: 44, h: 33, v: impact.sold, k: "Pieces Sold" }
  ];

  const links = [
    { href: "/impact", src: "/img/ref/menu-mission.webp", w: 43, h: 43, title: "Open the live ledger", hint: "Computed from real orders, never by hand" },
    { href: "/circle", src: "/img/ref/menu-hands.webp", w: 50, h: 34, title: "Asili Circle", hint: "Belong to the people who carry Kenyan culture" },
    { href: "/journal", src: "/img/ref/menu-leaf.webp", w: 44, h: 39, title: "Journal", hint: "Stories, culture and the people behind the work" }
  ];

  return (
    <div className="p-5">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/ref/menu-chart.webp" alt="" aria-hidden="true" width={48} height={44} className="flex-none mix-blend-multiply" />
          <div className="min-w-0">
            <h2 className="font-display text-[1.35rem] font-semibold leading-tight text-ink">Our Impact</h2>
            <p className="text-[0.8125rem] leading-snug text-stone">Creating lasting change together</p>
          </div>
        </div>
        <Link
          href="/impact"
          onClick={onNavigate}
          className="inline-flex min-h-[2.5rem] flex-none items-center gap-2 rounded-full bg-brand-tint/70 px-4 text-[0.875rem] font-semibold text-brand-deep transition-colors hover:bg-brand-tint"
        >
          View Impact Story
          <AIcon name="arrow" size={16} />
        </Link>
      </header>

      <dl className="mt-4 grid grid-cols-4 divide-x divide-ink/10 border-b border-ink/10 pb-4">
        {stats.map((s) => (
          <div key={s.k} className="flex min-w-0 flex-col items-center px-1.5 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt="" aria-hidden="true" width={s.w} height={s.h} className="mix-blend-multiply" />
            <dd className="mt-1.5 order-2 font-display text-[1.6rem] font-semibold leading-none lining-nums text-ink">{s.v}</dd>
            <dt className="order-3 mt-1 text-[0.75rem] leading-tight text-stone [overflow-wrap:anywhere]">{s.k}</dt>
          </div>
        ))}
      </dl>

      {split.length > 0 && (
        <section aria-label="How each sale is divided" className="border-b border-ink/10 py-3">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-label uppercase tracking-wider text-stone">Every sale, divided</p>
            <p className="font-mono text-label tabular-nums tracking-wider text-stone">{formatUSD(total)} recorded</p>
          </div>
          <div aria-hidden="true" className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full">
            {split.map((r) => (
              <span
                key={r.key}
                className="h-full"
                style={{
                  flexGrow: r.share,
                  flexBasis: 0,
                  backgroundColor: r.tint,
                  backgroundImage: `radial-gradient(circle at 50% 50%, ${r.bead} 0 2px, transparent 2.15px)`,
                  backgroundSize: "6px 100%",
                  backgroundRepeat: "repeat-x"
                }}
              />
            ))}
          </div>
          <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {split.map((r) => (
              <div key={r.key} className="flex items-center gap-1.5 text-[0.8125rem]">
                <span aria-hidden="true" className="h-2 w-2 flex-none rounded-full" style={{ backgroundColor: r.bead }} />
                <dt className="text-stone">{r.key}</dt>
                <dd className="font-medium tabular-nums text-ink">{r.share.toFixed(0)}%</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <ul className="divide-y divide-ink/[0.08]">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} onClick={onNavigate} className="group flex items-center gap-3.5 py-2.5">
              <span className="grid h-12 w-12 flex-none place-items-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.src} alt="" aria-hidden="true" width={l.w} height={l.h} className="mix-blend-multiply" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[1rem] font-semibold leading-tight text-ink group-hover:text-brand">{l.title}</span>
                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-stone">{l.hint}</span>
              </span>
              <AIcon name="chevron" size={18} className="text-ink/70 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-2 flex items-center justify-center gap-3 rounded-2xl bg-brand-tint/60 px-4 py-3 font-display text-[1.05rem] italic text-ink">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/ref/menu-tree.webp" alt="" aria-hidden="true" width={45} height={39} className="flex-none" />
        Together, we preserve Kenya&rsquo;s heritage
      </p>
    </div>
  );
}
