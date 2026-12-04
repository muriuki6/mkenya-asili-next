import clsx from "clsx";
import { CommunityGlyph, PinGlyph, BagGlyph, TrendGlyph } from "@/components/home/LedgerGlyphs";

const pad = (n: number) => String(n).padStart(2, "0");

/** Whole dollars when the total is whole ($187), cents only when there are some. */
function usd(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(n);
}

/**
 * The four recorded totals, as one rounded strip. Every figure is passed in
 * from the ledger query; nothing here is a sample.
 */
export function LedgerStrip({
  artisans,
  communities,
  bracelets,
  totalUSD
}: {
  artisans: number;
  communities: number;
  bracelets: number;
  totalUSD: number;
}) {
  const items = [
    {
      icon: <CommunityGlyph size={44} />,
      value: pad(artisans),
      label: "Artisans supported",
      sub: "Makers earning from their craft"
    },
    {
      icon: <PinGlyph size={38} />,
      value: pad(communities),
      label: "Partner communities",
      sub: "Communities represented"
    },
    {
      icon: <BagGlyph size={38} />,
      value: pad(bracelets),
      label: "Bracelets sold",
      sub: "Craft reaching new owners"
    },
    {
      icon: <TrendGlyph size={40} />,
      value: usd(totalUSD),
      label: "Total value created",
      sub: "Supporting Kenyan heritage"
    }
  ];

  return (
    <ul className="grid grid-cols-1 overflow-hidden rounded-[1.75rem] bg-bone ring-1 ring-brand/10 shadow-[0_30px_60px_-40px_rgb(var(--hair-rgb)/0.45)] min-[340px]:grid-cols-2 lg:grid-cols-4">
      {items.map((it, i) => (
        <li
          key={it.label}
          className={clsx(
            // phones: icon over the figure, two across (one across under 340px);
            // tablets: icon beside it, two across; desktop: four across
            "flex min-w-0 flex-col items-start gap-3 px-5 py-6 sm:flex-row sm:items-center sm:gap-4 sm:px-6 lg:px-7 lg:py-7",
            i > 0 && "border-t border-ink/10",
            i === 1 && "min-[340px]:border-l min-[340px]:border-t-0",
            i === 3 && "min-[340px]:border-l",
            i > 0 && "lg:border-l lg:border-t-0"
          )}
        >
          <span aria-hidden="true" className="flex h-11 w-12 flex-none items-center justify-center text-brand-deep">
            {it.icon}
          </span>
          <div className="min-w-0">
            <p className="[overflow-wrap:anywhere] font-display text-[clamp(1.9rem,1.5rem+1.8vw,2.9rem)] font-semibold leading-none tracking-[-0.01em] lining-nums tabular-nums text-ink">
              {it.value}
            </p>
            <p className="mt-2 [overflow-wrap:anywhere] font-display text-[1.0625rem] font-semibold leading-tight text-ink">
              {it.label}
            </p>
            <p className="mt-0.5 [overflow-wrap:anywhere] text-[0.8125rem] leading-snug text-stone">{it.sub}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
