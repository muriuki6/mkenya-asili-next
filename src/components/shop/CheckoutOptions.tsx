"use client";

import { useEffect, useRef, useState } from "react";

export type ShippingChoice = { id: string; name: string; description: string; priceUSD: number; freeOverUSD: number | null; countries: string[] | null };

export type Quote = {
  totals: { subtotalUSD: number; discountUSD: number; shippingUSD: number; taxUSD: number; taxIncludedUSD: number; totalUSD: number };
  taxLabel: string | null;
  taxInclusive: boolean;
  shippingError: string | null;
  discountError: string | null;
  discountApplied: boolean;
  minOrderUSD: number;
  belowMinimum: boolean;
};

const EVENT = "checkout-quote";

/** Delivery method + discount code fields (inside the form). Fetches a server-computed preview on change. */
export function CheckoutOptions({ methods }: { methods: ShippingChoice[] }) {
  const [methodId, setMethodId] = useState(methods[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [country, setCountry] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const el = document.getElementById("shippingCountry") as HTMLInputElement | null;
    const read = () => setCountry(el?.value ?? "");
    read();
    el?.addEventListener("input", read);
    return () => el?.removeEventListener("input", read);
  }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch("/api/checkout/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, methodId, country }) });
        const q = (await res.json()) as Quote;
        setMsg(q.discountError ?? (q.discountApplied ? "Code applied." : null));
        window.dispatchEvent(new CustomEvent(EVENT, { detail: q }));
      } catch { /* the server recomputes at checkout regardless */ }
    }, 250);
    return () => clearTimeout(timer.current);
  }, [methodId, code, country]);

  const country_l = country.trim().toLowerCase();
  const offered = methods.filter((m) => !m.countries || !country_l || m.countries.includes(country_l));

  return (
    <div className="mt-10 space-y-8">
      {methods.length > 0 && (
        <fieldset>
          <legend className="font-mono text-label uppercase tracking-wider text-stone">Delivery method</legend>
          <div className="mt-4 space-y-3">
            {offered.length === 0 && <p className="text-sm text-stone">We don’t have a delivery option for that country yet.</p>}
            {offered.map((m) => (
              <label key={m.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink/15 bg-white p-4 has-[:checked]:border-brand-deep">
                <input type="radio" name="shippingMethodId" value={m.id} checked={methodId === m.id} onChange={() => setMethodId(m.id)} className="mt-1" />
                <span className="flex-1">
                  <span className="block font-medium text-ink">{m.name}</span>
                  {m.description && <span className="block text-sm text-stone">{m.description}</span>}
                  {m.freeOverUSD !== null && <span className="block text-xs text-stone">Free for orders of ${m.freeOverUSD.toFixed(2)} or more</span>}
                </span>
                <span className="tabular-nums text-ink">${m.priceUSD.toFixed(2)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label htmlFor="discountCode" className="font-mono text-label uppercase tracking-wider text-stone">Discount code</label>
        <input id="discountCode" name="discountCode" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" className="mt-3 block min-h-[48px] w-full max-w-xs rounded-[10px] border border-ink/20 bg-white px-4 uppercase" placeholder="Optional" />
        {msg && <p className="mt-2 text-sm text-stone" role="status">{msg}</p>}
      </div>
    </div>
  );
}

/** Summary rows in the sidebar; updates from the server preview. Falls back to the server-rendered subtotal. */
export function QuoteTotals({ subtotalUSD, kesRate }: { subtotalUSD: number; kesRate: number }) {
  const [q, setQ] = useState<Quote | null>(null);
  useEffect(() => {
    const h = (e: Event) => setQ((e as CustomEvent<Quote>).detail);
    window.addEventListener(EVENT, h);
    return () => window.removeEventListener(EVENT, h);
  }, []);
  const t = q?.totals ?? { subtotalUSD, discountUSD: 0, shippingUSD: 0, taxUSD: 0, taxIncludedUSD: 0, totalUSD: subtotalUSD };
  const usd = (n: number) => `$${n.toFixed(2)}`;
  const Row = ({ k, v, muted }: { k: string; v: string; muted?: boolean }) => (
    <div className="flex items-baseline justify-between gap-4"><dt className="text-[0.9375rem] text-stone">{k}</dt><dd className={`tabular-nums text-[0.9375rem] ${muted ? "text-stone" : "text-ink"}`}>{v}</dd></div>
  );
  return (
    <dl className="mt-6 space-y-3" aria-live="polite">
      <Row k="Subtotal" v={usd(t.subtotalUSD)} />
      {t.discountUSD > 0 && <Row k="Discount" v={`−${usd(t.discountUSD)}`} />}
      <Row k="Delivery" v={q?.shippingError ? "—" : t.shippingUSD > 0 ? usd(t.shippingUSD) : q ? "Free" : "Calculated next"} muted />
      {t.taxUSD > 0 && <Row k={q?.taxLabel ?? "Tax"} v={usd(t.taxUSD)} />}
      {t.taxIncludedUSD > 0 && <Row k={`Includes ${q?.taxLabel ?? "tax"}`} v={usd(t.taxIncludedUSD)} muted />}
      <div className="flex items-baseline justify-between gap-4 border-t border-ink/15 pt-3.5">
        <dt className="font-display text-[1.1rem] text-ink">Total</dt>
        <dd className="font-display text-[1.5rem] tabular-nums text-ink">{usd(t.totalUSD)}<small className="ml-2 font-mono text-xs text-stone">Ksh {Math.round(t.totalUSD * kesRate).toLocaleString("en-KE")} indicative</small></dd>
      </div>
      {q?.shippingError && <p className="text-sm text-danger">{q.shippingError}</p>}
      {q?.belowMinimum && <p className="text-sm text-danger">The minimum order is {usd(q.minOrderUSD)}.</p>}
    </dl>
  );
}
