"use client";

import { useState } from "react";
import clsx from "clsx";
import { LEDGER_SPLIT, formatUSD, formatKes, usdToKes } from "@/lib/money";
import { ArtisanGlyph, CommunityGlyph, PlatformGlyph } from "@/components/home/LedgerGlyphs";

/**
 * The slider range comes from the real in-stock price range in the database,
 * and the split comes from the same LEDGER_SPLIT constant checkout uses to
 * write ledger entries — so this shows exactly how a real order divides.
 *
 * Left: currency, price and slider. Right: the three shares, each with its
 * mark, its percentage and its amount.
 */
export default function SplitCalculator({
  minUSD,
  maxUSD,
}: {
  minUSD: number;
  maxUSD: number;
}) {
  const [currency, setCurrency] = useState<"USD" | "KES">("USD");
  const min = currency === "USD" ? minUSD : usdToKes(minUSD);
  const max = currency === "USD" ? maxUSD : usdToKes(maxUSD);
  const step = currency === "USD" ? 1 : 50;
  const [price, setPrice] = useState<number>(Math.round((minUSD + maxUSD) / 2));

  function switchTo(next: "USD" | "KES") {
    if (next === currency) return;
    const ratio = (price - min) / Math.max(1, max - min);
    const nmin = next === "USD" ? minUSD : usdToKes(minUSD);
    const nmax = next === "USD" ? maxUSD : usdToKes(maxUSD);
    const nstep = next === "USD" ? 1 : 50;
    setPrice(Math.round((nmin + ratio * (nmax - nmin)) / nstep) * nstep);
    setCurrency(next);
  }

  const fmt = (n: number) => (currency === "USD" ? formatUSD(n) : formatKes(n));
  const artisan = Math.round(price * LEDGER_SPLIT.ARTISAN * 100) / 100;
  const platform = Math.round(price * LEDGER_SPLIT.PLATFORM * 100) / 100;
  const community = Math.round((price - artisan - platform) * 100) / 100;
  const pct = (share: number) => `${Math.round(share * 100)}%`;

  const value = Math.min(max, Math.max(min, price));
  const progress = Math.round(((value - min) / Math.max(1, max - min)) * 100);

  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
      <div className="mx-auto w-full min-w-0 max-w-[32rem] text-center">
        <div
          className="inline-flex rounded-full bg-bone p-1 ring-1 ring-brand/15 shadow-[0_8px_24px_-14px_rgb(var(--hair-rgb)/0.35)]"
          role="group"
          aria-label="Currency"
        >
          {(["USD", "KES"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={currency === k}
              onClick={() => switchTo(k)}
              className={clsx(
                "min-h-[44px] min-w-[84px] rounded-full px-[22px] text-[1.0625rem] font-medium transition-colors duration-200",
                currency === k
                  ? "bg-brand text-bone shadow-[0_6px_14px_-6px_rgb(var(--brand-deep-rgb)/0.7)]"
                  : "text-brand-deep hover:bg-brand-tint/50"
              )}
            >
              {k}
            </button>
          ))}
        </div>

        <p
          className="mt-8 font-display text-[clamp(2.75rem,1.7rem+4.2vw,5rem)] font-semibold leading-none tracking-[-0.02em] lining-nums tabular-nums text-ink"
          aria-live="polite"
        >
          {fmt(price)}
        </p>

        <label htmlFor="split-price" className="sr-only">
          Bracelet price in {currency}
        </label>
        <input
          id="split-price"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="ledger-range mt-9"
          style={{ ["--p" as string]: `${progress}%` }}
        />
        <div className="mt-3 flex justify-between text-[0.9375rem] tabular-nums text-ink/80">
          <span>{fmt(min)}</span>
          <span>{fmt(max)}</span>
        </div>

        <p className="mx-auto mt-6 max-w-sm text-meta text-stone">
          Range taken from the bracelets currently in stock. The split is our published ledger split (
          {Math.round(LEDGER_SPLIT.ARTISAN * 100)}/{Math.round(LEDGER_SPLIT.PLATFORM * 100)}/
          {Math.round(LEDGER_SPLIT.COMMUNITY * 100)}), the same one applied at checkout.
        </p>
      </div>

      <ul className="min-w-0 rounded-[1.75rem] bg-bone px-5 py-2 ring-1 ring-brand/10 shadow-[0_30px_60px_-36px_rgb(var(--hair-rgb)/0.45)] sm:px-7">
        <Row
          icon={<ArtisanGlyph size={32} />}
          label="Artisan"
          share={pct(LEDGER_SPLIT.ARTISAN)}
          amount={fmt(artisan)}
          note="Fair remuneration for the maker."
        />
        <Row
          icon={<PlatformGlyph size={36} />}
          label="Platform"
          share={pct(LEDGER_SPLIT.PLATFORM)}
          amount={fmt(platform)}
          note="Technology, materials & operations."
        />
        <Row
          icon={<CommunityGlyph size={38} />}
          label="Community"
          share={pct(LEDGER_SPLIT.COMMUNITY)}
          amount={fmt(community)}
          note="A contribution towards community initiatives."
        />
      </ul>
    </div>
  );
}

function Row({
  icon,
  label,
  share,
  amount,
  note
}: {
  icon: React.ReactNode;
  label: string;
  share: string;
  amount: string;
  note: string;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-ink/10 py-5 first:border-t-0 sm:gap-x-5">
      <span
        aria-hidden="true"
        className="grid h-14 w-14 flex-none place-items-center rounded-full bg-brand-tint/70 text-brand-deep sm:h-16 sm:w-16 [&>svg]:h-[62%] [&>svg]:w-[62%]"
      >
        {icon}
      </span>
      {/* If the text is enlarged until this row cannot hold all three parts,
          the percentage and amount drop to their own line instead of
          squeezing the words into a sliver. */}
      <div className="min-w-0 flex-1 basis-[6.5rem]">
        <b className="block [overflow-wrap:anywhere] font-display text-[1.3rem] font-semibold leading-tight text-ink">{label}</b>
        <small className="mt-1 block [overflow-wrap:anywhere] text-[0.9rem] leading-snug text-stone">{note}</small>
      </div>
      <div className="ml-auto flex flex-col items-end gap-1.5 text-right">
        <span className="rounded-full bg-brand-tint/70 px-3.5 py-0.5 font-display text-[1.0625rem] font-semibold lining-nums tabular-nums text-brand-deep">
          {share}
        </span>
        <span className="font-display text-[1.45rem] font-semibold leading-none lining-nums tabular-nums text-brand-deep">
          {amount}
        </span>
      </div>
    </li>
  );
}
