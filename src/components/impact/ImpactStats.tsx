import clsx from "clsx";
import { ArtisanGlyph, BagGlyph, CommunityGlyph } from "@/components/home/LedgerGlyphs";

/** Stacked coins, for "total distributed". Solid, 32 grid, like the other ledger marks. */
function CoinsGlyph({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false" className="flex-none">
      <ellipse cx="16" cy="7.500" rx="9" ry="3.600" />
      <path d="M7 11.200v3.300c0 2 4 3.600 9 3.600s9-1.600 9-3.600v-3.300c-2 1.700-5.500 2.600-9 2.600s-7-.9-9-2.600Z" />
      <path d="M7 18.700V22c0 2 4 3.600 9 3.600s9-1.600 9-3.600v-3.300c-2 1.700-5.500 2.600-9 2.600s-7-.9-9-2.600Z" />
    </svg>
  );
}

/**
 * The four live totals as one white rounded strip. Every figure is passed in
 * from the impact queries; nothing here is a sample.
 */
export function ImpactStats({
  communities,
  artisans,
  totalLabel,
  pieces
}: {
  communities: number;
  artisans: number;
  totalLabel: string;
  pieces: number;
}) {
  const items = [
    { icon: <CommunityGlyph size={42} />, value: communities, label: "Communities supported" },
    { icon: <ArtisanGlyph size={36} />, value: artisans, label: "Artisans paid" },
    { icon: <CoinsGlyph size={38} />, value: totalLabel, label: "Total distributed" },
    { icon: <BagGlyph size={38} />, value: pieces, label: "Pieces sold" }
  ];

  return (
    <dl className="mt-6 grid grid-cols-1 overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-brand/10 shadow-[0_30px_60px_-40px_rgb(var(--hair-rgb)/0.45)] min-[340px]:grid-cols-2 lg:grid-cols-4">
      {items.map((it, i) => (
        <div
          key={it.label}
          className={clsx(
            "flex min-w-0 flex-col items-start gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6 lg:px-7 lg:py-5",
            i > 0 && "border-t border-ink/10",
            i === 1 && "min-[340px]:border-l min-[340px]:border-t-0",
            i === 3 && "min-[340px]:border-l",
            i > 0 && "lg:border-l lg:border-t-0"
          )}
        >
          <span aria-hidden="true" className="flex h-11 w-12 flex-none items-center justify-center text-brand">
            {it.icon}
          </span>
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="mt-2 [overflow-wrap:anywhere] font-mono text-label uppercase tracking-wider text-stone">{it.label}</dt>
            <dd className="[overflow-wrap:anywhere] font-display text-[clamp(1.7rem,1.3rem+1.5vw,2.6rem)] font-semibold leading-none lining-nums tabular-nums text-ink">
              {it.value}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
