export function formatUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(amount);
}
export const formatUsd = formatUSD;

/** Single display conversion rate. Update here when the indicative rate changes. */
export const USD_TO_KES_RATE = Number(process.env.NEXT_PUBLIC_USD_TO_KES) || 129;

/** Convert using the shared indicative exchange rate and round to clean retail tens. */
export function usdToKes(usd: number): number {
  return Math.round((usd * USD_TO_KES_RATE) / 10) * 10;
}

export function formatKes(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    maximumFractionDigits: 0
  }).format(amount).replace(/^/, "Ksh ");
}

/**
 * What an order is stored as. `orders.total_amount` and `order_items.unit_price`
 * are always in the order's own `currency`, because every screen formats them
 * by that label. Catalogue prices are USD, so a KES receipt must be converted
 * before it is written; the impact ledger stays in USD regardless.
 */
export function receiptAmount(usd: number, currency: "USD" | "KES"): number {
  return currency === "KES" ? usdToKes(usd) : usd;
}

/** An order amount back in USD, for revenue totals that mix both currencies. */
export function receiptToUsd(amount: number, currency: "USD" | "KES"): number {
  return currency === "KES" ? Math.round((amount / USD_TO_KES_RATE) * 100) / 100 : amount;
}

export function availablePieceLabel(stock: number): string {
  if (stock <= 0) return "Sold out";
  return stock === 1 ? "One piece available" : `${stock} pieces available`;
}

export function formatMoney(amount: number, currency: "USD" | "KES"): string {
  return currency === "USD" ? formatUSD(amount) : formatKes(amount);
}

// The impact split every sale is divided into. Kept in one place so the
// marketing copy, checkout, admin ledger view and seed data can't drift
// apart. See README for how this maps to the product's concept note.
export const LEDGER_SPLIT = {
  ARTISAN: 0.6,
  PLATFORM: 0.3,
  COMMUNITY: 0.1
} as const;

export function splitAmount(totalUSD: number) {
  return {
    ARTISAN: round2(totalUSD * LEDGER_SPLIT.ARTISAN),
    PLATFORM: round2(totalUSD * LEDGER_SPLIT.PLATFORM),
    COMMUNITY: round2(totalUSD * LEDGER_SPLIT.COMMUNITY)
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function formatDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

/**
 * Date and time to the minute.
 *
 * Used where the order of two events matters — an audit trail and a stock
 * ledger are read by looking for what happened just before something else, and
 * a date with no time cannot answer that.
 */
export function formatDateTime(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}
