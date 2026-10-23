/**
 * Payment amounts are integers in minor units (cents). KES has 100 cents to the
 * shilling; M-Pesa Express accepts whole shillings only, so a charge is rounded
 * UP to the next whole shilling at the boundary (never down, never silently
 * dropping cents the shopper owes). Floats never cross into a payment record.
 */
export type Currency = "KES" | "USD";

export function toMinor(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Invalid amount");
  return Math.round(amount * 100);
}
export function fromMinor(minor: number): number {
  return minor / 100;
}
/** Whole shillings for M-Pesa, rounding up. 12_345 minor (KES 123.45) → 124. */
export function mpesaWholeShillings(minorKes: number): number {
  if (!Number.isInteger(minorKes) || minorKes <= 0) throw new Error("Invalid amount");
  return Math.ceil(minorKes / 100);
}

/**
 * Convert at a LOCKED rate: the rate is captured when the order is priced and
 * stored with it, so the amount charged cannot drift between pricing and
 * payment. `rate` is KES per 1 USD.
 */
export function usdMinorToKesMinor(usdMinor: number, rate: number): number {
  if (!(rate > 0)) throw new Error("Invalid rate");
  return Math.round(usdMinor * rate);
}
