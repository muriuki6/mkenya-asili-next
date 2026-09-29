"use client";

import Link from "next/link";
import clsx from "clsx";
import { formatUSD } from "@/lib/money";
import { ArrowHead, PanelHeading } from "./parts";
import type { HeaderImpact } from "@/lib/header-data";

const STAGES = ["People", "Communities", "Craftsmanship", "Impact"] as const;

/**
 * The Impact panel.
 *
 * The brief here is the shortest one: a subtle hint that the work runs people →
 * communities → craftsmanship → impact, and no more graphics than that. So the
 * panel is two things and stops.
 *
 * The progression is four beads on a line that draws itself in when the panel
 * opens. Underneath it the ledger split is drawn the way the rest of the
 * platform draws a bracelet: a strand of beads, with each colour run as long as
 * that bucket's share. The bar and the numbers therefore cannot disagree, and
 * the figures come from the same `getImpactSummary` query the Impact page
 * renders. Colours are the design tokens, not literals, so the strand cannot
 * drift from the palette.
 */
export function ImpactMenu({
  impact,
  open,
  onNavigate
}: {
  impact: HeaderImpact;
  open: boolean;
  onNavigate: () => void;
}) {
  const total = impact.totalUSD;
  const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);

  const rows = [
    {
      key: "Artisan",
      usd: impact.artisanUSD,
      share: pct(impact.artisanUSD),
      bead: "rgb(var(--ochre-deep-rgb))",
      tint: "rgb(var(--ochre-rgb) / 0.16)"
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
      bead: "rgb(var(--moss-rgb))",
      tint: "rgb(var(--moss-rgb) / 0.16)"
    }
  ].filter((r) => r.share > 0);

  return (
    <div className="shell grid grid-cols-12 gap-x-10 gap-y-9 py-9 lg:py-11">
      <section aria-label="How the work reaches someone" className="col-span-12 lg:col-span-7">
        <PanelHeading>How it reaches someone</PanelHeading>

        <ol className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-4 sm:flex-nowrap">
          {STAGES.map((stage, i) => (
            <li key={stage} className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
              <span className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid h-6 w-6 flex-none place-items-center rounded-full border border-ink/20 font-mono text-[0.5625rem] tabular-nums text-stone"
                >
                  {i + 1}
                </span>
                <span className="whitespace-nowrap text-[0.9375rem] text-ink">{stage}</span>
              </span>

              {i < STAGES.length - 1 && (
                <span aria-hidden="true" className="hidden h-px flex-1 bg-ink/15 sm:block">
                  <span
                    className={clsx(
                      "block h-px w-full origin-left bg-moss",
                      "transition-transform duration-700 ease-editorial",
                      open ? "scale-x-100" : "scale-x-0"
                    )}
                    style={{ transitionDelay: open ? `${140 + i * 140}ms` : "0ms" }}
                  />
                </span>
              )}
            </li>
          ))}
        </ol>

        <p className="mt-8 max-w-prose border-t border-ink/12 pt-5 text-[0.9375rem] leading-relaxed text-stone">
          Every figure here is computed live from the orders in this
          application. Nothing on the ledger is written by hand, and nothing on
          it is an estimate of what we hope to do.
        </p>
      </section>

      {/* the split, as a strand */}
      <section aria-label="How each sale is divided" className="col-span-12 lg:col-span-5">
        <PanelHeading>Every sale, divided</PanelHeading>

        {rows.length === 0 ? (
          <p className="mt-5 text-[0.9375rem] leading-relaxed text-stone">
            No sales have been recorded yet, so there is nothing to divide.
          </p>
        ) : (
          <>
            <div aria-hidden="true" className="mt-6 flex h-3 w-full overflow-hidden rounded-[2px]">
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

            <dl className="mt-5">
              {rows.map((r) => (
                <div
                  key={r.key}
                  className="flex items-baseline justify-between gap-4 border-t border-ink/12 py-2.5 first:border-t-0"
                >
                  <dt className="flex items-center gap-2.5 text-[0.9375rem] text-ink">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 flex-none rounded-full"
                      style={{ backgroundColor: r.bead }}
                    />
                    {r.key}
                  </dt>
                  <dd className="flex items-baseline gap-3 font-mono text-meta tabular-nums">
                    <span className="text-ink">{formatUSD(r.usd)}</span>
                    <span className="w-9 text-right text-stone-faint">
                      {r.share.toFixed(0)}%
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}

        <p className="mt-4 font-mono text-label tabular-nums tracking-wider text-stone">
          {impact.makers} makers &middot; {impact.communities} communities &middot;{" "}
          {impact.sold} sold &middot; {formatUSD(total)} distributed
        </p>

        <Link
          href="/impact"
          onClick={onNavigate}
          className="mt-6 inline-flex items-center gap-2 font-mono text-label uppercase tracking-wider text-ink transition-colors duration-200 hover:text-moss"
        >
          Open the live ledger
          <ArrowHead />
        </Link>
      </section>
    </div>
  );
}
