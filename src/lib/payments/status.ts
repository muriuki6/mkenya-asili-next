/**
 * Payment status is separate from order status. A payment moves forward only,
 * along these edges; there is deliberately no edge from a failed, cancelled or
 * expired payment to SUCCEEDED. A payment becomes SUCCEEDED only when the
 * provider confirms it server-to-server — never from a redirect, never because
 * an administrator clicked a button. A customer who really did pay after a
 * failure gets a NEW payment attempt (and the old one stays in the history).
 */
export type PaymentStatus =
  | "INITIATED" // created, nothing sent yet
  | "PENDING" // sent to the provider, awaiting the customer / confirmation
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUND_PENDING"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "DISPUTED";

const EDGES: Record<PaymentStatus, PaymentStatus[]> = {
  INITIATED: ["PENDING", "FAILED", "CANCELLED", "EXPIRED"],
  PENDING: ["SUCCEEDED", "FAILED", "CANCELLED", "EXPIRED"],
  SUCCEEDED: ["REFUND_PENDING", "PARTIALLY_REFUNDED", "REFUNDED", "DISPUTED"],
  FAILED: [],
  CANCELLED: [],
  EXPIRED: [],
  REFUND_PENDING: ["REFUNDED", "PARTIALLY_REFUNDED", "SUCCEEDED"],
  PARTIALLY_REFUNDED: ["REFUND_PENDING", "REFUNDED", "DISPUTED"],
  REFUNDED: [],
  DISPUTED: ["SUCCEEDED", "REFUNDED"]
};

export const TERMINAL: ReadonlySet<PaymentStatus> = new Set(["FAILED", "CANCELLED", "EXPIRED", "REFUNDED"]);

export function canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return EDGES[from].includes(to);
}

/** Throws on an illegal move, so a bug cannot quietly mark a failed payment paid. */
export function assertTransition(from: PaymentStatus, to: PaymentStatus): void {
  if (!canTransition(from, to)) throw new Error(`Illegal payment status change ${from} → ${to}`);
}
