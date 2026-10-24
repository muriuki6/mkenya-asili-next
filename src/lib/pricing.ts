/**
 * Order pricing, in USD (the catalogue currency). Pure: no database, so the
 * rules can be tested exhaustively. The server calls this at checkout with
 * prices read from the database, never anything the browser sent.
 */

export type DiscountRule = {
  id: string;
  code: string;
  kind: "PERCENT" | "FIXED";
  value: number;
  minSubtotalUSD: number | null;
  maxUses: number | null;
  usedCount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
};

export type ShippingRule = {
  id: string;
  name: string;
  priceUSD: number;
  freeOverUSD: number | null;
  /** Lower-cased country names, or null for everywhere. */
  countries: string[] | null;
  active: boolean;
};

export type TaxRule = { ratePercent: number; inclusive: boolean; label: string };

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Why a code can't be used, or null when it can. Messages are shown to the customer. */
export function discountProblem(d: DiscountRule | null, subtotalUSD: number, now = new Date()): string | null {
  if (!d || !d.active) return "That discount code isn't valid.";
  if (d.startsAt && d.startsAt > now) return "That discount code isn't active yet.";
  if (d.endsAt && d.endsAt < now) return "That discount code has expired.";
  if (d.maxUses !== null && d.usedCount >= d.maxUses) return "That discount code has been fully used.";
  if (d.minSubtotalUSD !== null && subtotalUSD < d.minSubtotalUSD) {
    return `That code needs an order of at least $${d.minSubtotalUSD.toFixed(2)}.`;
  }
  return null;
}

export function discountAmountUSD(d: DiscountRule, subtotalUSD: number): number {
  const raw = d.kind === "PERCENT" ? (subtotalUSD * Math.min(Math.max(d.value, 0), 100)) / 100 : d.value;
  return round2(Math.min(Math.max(raw, 0), subtotalUSD));
}

export function shippingFor(
  methods: ShippingRule[],
  methodId: string | null,
  country: string,
  subtotalUSD: number
): { method: ShippingRule | null; amountUSD: number; error?: string } {
  const c = country.trim().toLowerCase();
  const usable = methods.filter((m) => m.active && (!m.countries || m.countries.includes(c)));
  // No shipping configured at all: no charge (the previous behaviour).
  if (methods.filter((m) => m.active).length === 0) return { method: null, amountUSD: 0 };
  if (usable.length === 0) return { method: null, amountUSD: 0, error: "We don't have a delivery option for that country yet." };
  const m = usable.find((x) => x.id === methodId);
  if (!m) return { method: null, amountUSD: 0, error: "Choose a delivery method." };
  const free = m.freeOverUSD !== null && subtotalUSD >= m.freeOverUSD;
  return { method: m, amountUSD: free ? 0 : round2(m.priceUSD) };
}

export type Totals = {
  subtotalUSD: number;
  discountUSD: number;
  shippingUSD: number;
  taxUSD: number;
  /** Tax that is already inside the prices (shown, not added). */
  taxIncludedUSD: number;
  totalUSD: number;
};

export function computeTotals(input: {
  subtotalUSD: number;
  discountUSD: number;
  shippingUSD: number;
  tax: TaxRule | null;
}): Totals {
  const subtotalUSD = round2(input.subtotalUSD);
  const discountUSD = round2(Math.min(input.discountUSD, subtotalUSD));
  const shippingUSD = round2(input.shippingUSD);
  const taxable = subtotalUSD - discountUSD;
  let taxUSD = 0;
  let taxIncludedUSD = 0;
  if (input.tax && input.tax.ratePercent > 0) {
    const r = input.tax.ratePercent / 100;
    if (input.tax.inclusive) taxIncludedUSD = round2(taxable - taxable / (1 + r));
    else taxUSD = round2(taxable * r);
  }
  return { subtotalUSD, discountUSD, shippingUSD, taxUSD, taxIncludedUSD, totalUSD: round2(taxable + shippingUSD + taxUSD) };
}
