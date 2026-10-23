"use client";

import { useState } from "react";
import clsx from "clsx";
import { LEDGER_SPLIT, formatUSD, formatKes, usdToKes } from "@/lib/money";

/**
 * The slider range comes from the real in-stock price range in the database,
 * and the split comes from the same LEDGER_SPLIT constant checkout uses to
 * write ledger entries — so this shows exactly how a real order divides.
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

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
      <div>
        <div className="inline-flex border border-bone/25 p-0.5" role="group" aria-label="Currency">
          {(["USD", "KES"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={currency === k}
              onClick={() => switchTo(k)}
              className={clsx(
                "min-h-[38px] px-5 font-mono text-label uppercase tracking-wider transition-colors duration-200",
                currency === k ? "bg-brand text-ink" : "text-bone/70 hover:text-bone"
              )}
            >
              {k}
            </button>
          ))}
        </div>

        <p
          className="mt-8 font-display text-[clamp(2.6rem,1.8rem+3.4vw,4.4rem)] font-medium leading-none tabular-nums text-bone"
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
          value={Math.min(max, Math.max(min, price))}
          onChange={(e) => setPrice(Number(e.target.value))}
          className="mt-7 h-6 w-full cursor-pointer accent-brand"
        />
        <div className="mt-2 flex justify-between font-mono text-label tabular-nums text-bone/60">
          <span>{fmt(min)}</span>
          <span>{fmt(max)}</span>
        </div>

        <p className="mt-6 max-w-md text-[0.9375rem] leading-relaxed text-bone/60">
          Range taken from the bracelets currently in stock. The split is our published ledger split
          ({Math.round(LEDGER_SPLIT.ARTISAN * 100)}/
          {Math.round(LEDGER_SPLIT.PLATFORM * 100)}/{Math.round(LEDGER_SPLIT.COMMUNITY * 100)}), the same
          one applied at checkout.
        </p>
      </div>

      <div>
        <div className="flex h-2.5 gap-0.5" aria-hidden="true">
          <i
            className="block h-full bg-brand transition-[width] duration-300 ease-editorial"
            style={{ width: `${LEDGER_SPLIT.ARTISAN * 100}%` }}
          />
          <i
            className="block h-full bg-bone/35 transition-[width] duration-300 ease-editorial"
            style={{ width: `${LEDGER_SPLIT.PLATFORM * 100}%` }}
          />
          <i
            className="block h-full bg-bone transition-[width] duration-300 ease-editorial"
            style={{ width: `${LEDGER_SPLIT.COMMUNITY * 100}%` }}
          />
        </div>

        <ul className="mt-8">
          <Row
            swatch="bg-brand"
            label="Artisan"
            amount={fmt(artisan)}
            note="Fair remuneration for the maker who created the piece."
          />
          <Row
            swatch="bg-bone/35"
            label="Platform"
            amount={fmt(platform)}
            note="Technology, materials, logistics, operations, storytelling and quality control."
          />
          <Row
            swatch="bg-bone"
            label="Community"
            amount={fmt(community)}
            note="A ring-fenced contribution toward initiatives the community agrees."
          />
        </ul>
      </div>
    </div>
  );
}

function Row({
  swatch,
  label,
  amount,
  note
}: {
  swatch: string;
  label: string;
  amount: string;
  note: string;
}) {
  return (
    <li className="grid grid-cols-[10px_1fr_auto] items-baseline gap-x-4 gap-y-1.5 border-t border-bone/20 py-5 last:border-b-0">
      <span aria-hidden="true" className={clsx("h-2.5 w-2.5 self-center", swatch)} />
      <b className="font-mono text-label uppercase tracking-wider text-bone/70">{label}</b>
      <span className="font-display text-[1.5rem] font-medium tabular-nums text-bone">{amount}</span>
      <small className="col-start-2 col-span-2 text-[0.875rem] leading-relaxed text-bone/50">{note}</small>
    </li>
  );
}
