import { assertTransition, TERMINAL, type PaymentStatus } from "./status";

/**
 * The one place a payment becomes SUCCEEDED.
 *
 * Inputs are only ever a provider reference (from a callback, an IPN or a
 * return redirect — all untrusted) and a `verify` function that asks the
 * provider directly. Nothing from the untrusted message decides the outcome.
 */
export type PaymentRecord = {
  id: string;
  provider: string;
  providerRef: string;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
};

export interface PaymentStore {
  findByProviderRef(provider: string, ref: string): Promise<PaymentRecord | null>;
  /** Must be atomic: apply the change and append the history row together, or neither. */
  applyStatus(id: string, from: PaymentStatus, to: PaymentStatus, detail: Record<string, unknown>): Promise<boolean>;
}

export type Verified = { state: "succeeded" | "failed" | "cancelled" | "pending"; amountMinor?: number; currency?: string; detail?: Record<string, unknown> };

export type SettleResult =
  | { kind: "unknown-payment" }
  | { kind: "already-final"; status: PaymentStatus }
  | { kind: "still-pending" }
  | { kind: "amount-mismatch" }
  | { kind: "updated"; status: PaymentStatus }
  | { kind: "lost-race" };

export async function settle(store: PaymentStore, provider: string, ref: string, verify: () => Promise<Verified>): Promise<SettleResult> {
  const p = await store.findByProviderRef(provider, ref);
  if (!p) return { kind: "unknown-payment" };
  // Idempotency / replay: a repeated callback for a settled payment changes nothing.
  if (p.status === "SUCCEEDED" || TERMINAL.has(p.status)) return { kind: "already-final", status: p.status };

  const v = await verify();
  if (v.state === "pending") return { kind: "still-pending" };

  if (v.state === "succeeded") {
    // The provider says paid: it must be paid the right amount, in the right currency.
    if (v.amountMinor !== undefined && v.amountMinor !== p.amountMinor) return { kind: "amount-mismatch" };
    if (v.currency !== undefined && v.currency !== p.currency) return { kind: "amount-mismatch" };
  }
  const to: PaymentStatus = v.state === "succeeded" ? "SUCCEEDED" : v.state === "cancelled" ? "CANCELLED" : "FAILED";
  assertTransition(p.status, to);
  const ok = await store.applyStatus(p.id, p.status, to, v.detail ?? {});
  return ok ? { kind: "updated", status: to } : { kind: "lost-race" };
}
