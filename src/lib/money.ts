export function formatUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(amount);
}

export function formatKES(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatMoney(amount: number, currency: "USD" | "KES"): string {
  return currency === "USD" ? formatUSD(amount) : formatKES(amount);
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
