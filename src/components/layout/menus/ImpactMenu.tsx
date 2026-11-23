"use client";

import { formatUSD } from "@/lib/money";
import { GroupLabel, MenuRow } from "./parts";
import type { HeaderImpact } from "@/lib/header-data";

/**
 * The Impact dropdown.
 *
 * One picture and one link. The ledger split is drawn the way the rest of the
 * platform draws a bracelet: a strand of beads, with each colour run as long as
 * that bucket's share. The strand and the numbers cannot disagree, and the
 * figures come from the same `getImpactSummary` query the Impact page renders.
 * Colours are the design tokens, not literals, so the strand cannot drift from
 * the palette.
 */
export function ImpactMenu({ impact, onNavigate }: { impact: HeaderImpact; open?: boolean; onNavigate: () => void }) {
  const total = impact.totalUSD;
  const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);

  const rows = [
    {
      key: "Artisan",
      usd: impact.artisanUSD,
      share: pct(impact.artisanUSD),
      bead: "rgb(var(--brand-deep-rgb))",
      tint: "rgb(var(--brand-rgb) / 0.16)"
    },
    {
      key: "Platform",
      usd: impact.platformUSD,
      share: pct(impact.platformUSD),
      bead: "rgb(var(--stone-rgb))",
      tint: "rgb(var(--stone-rgb) / 0.14)"
    },
    {
      key: "Community",
      usd: impact.communityUSD,
      share: pct(impact.communityUSD),
      bead: "rgb(var(--brand-rgb))",
      tint: "rgb(var(--brand-rgb) / 0.16)"
    }
  ].filter((r) => r.share > 0);

  return (
    <div className="p-2">
      <section aria-label="How each sale is divided" className="px-2.5 pb-3">
        <GroupLabel className="px-0">Every sale, divided</GroupLabel>

        {rows.length === 0 ? (
          <p className="text-[0.9375rem] leading-relaxed text-stone">
            No sales have been recorded yet, so there is nothing to divide.
          </p>
        ) : (
          <>
            <div aria-hidden="true" className="flex h-3 w-full overflow-hidden rounded-full">
              {rows.map((r) => (
                <span
                  key={r.key}
                  className="h-full"
                  style={{
                    flexGrow: r.share,
                    flexBasis: 0,
                    backgroundColor: r.tint,
                    backgroundImage: `radial-gradient(circle at 50% 50%, ${r.bead} 0 2.1px, transparent 2.25px)`,
                    backgroundSize: "7px 100%",
                    backgroundRepeat: "repeat-x"
                  }}
                />
              ))}
            </div>

            <dl className="mt-3">
              {rows.map((r) => (
                <div key={r.key} className="flex items-baseline justify-between gap-4 py-1.5">
                  <dt className="flex items-center gap-2.5 text-[0.9375rem] text-ink">
                    <span aria-hidden="true" className="h-2 w-2 flex-none rounded-full" style={{ backgroundColor: r.bead }} />
                    {r.key}
                  </dt>
                  <dd className="flex items-baseline gap-3 font-mono text-[0.8125rem] tabular-nums">
                    <span className="text-ink">{formatUSD(r.usd)}</span>
                    <span className="w-9 text-right text-stone">{r.share.toFixed(0)}%</span>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}

        <p className="mt-2 font-mono text-[0.75rem] tabular-nums leading-relaxed tracking-wider text-stone">
          {impact.makers} makers &middot; {impact.communities} communities &middot; {impact.sold} sold
        </p>
      </section>

      <div className="border-t border-ink/10 pt-1">
        <MenuRow href="/impact" title="Open the live ledger" hint="Computed from real orders, never by hand" onNavigate={onNavigate} />
      </div>
    </div>
  );
}
