import "server-only";
import { and, desc, eq, lt } from "drizzle-orm";
import { db } from "@/db/client";
import { orders, paymentEvents, payments, webhookReceipts } from "@/db/schema";
import { USD_TO_KES_RATE } from "@/lib/money";
import { toMinor } from "./money";
import { maskMsisdn, normaliseKenyanMsisdn } from "./phone";
import { mpesaConfigFromEnv, stkPush, stkQuery } from "./mpesa";
import { pesapalConfigFromEnv, submitOrder, getStatus } from "./pesapal";
import { makePaymentStore } from "./store-core";
import { settle, type SettleResult, type Verified } from "./settle";
import { PENDING_MINUTES } from "./config";

const store = makePaymentStore(db);

export class PaymentError extends Error {}

type OrderRef = { id: string; totalAmount: number; totalAmountMinor?: number; currency: "USD" | "KES" };

async function newPayment(order: OrderRef, provider: string, method: string, attempt = 1) {
  if (order.currency !== "KES") throw new PaymentError("Payments are taken in Kenyan shillings.");
  const [row] = await db
    .insert(payments)
    .values({
      orderId: order.id,
      provider,
      method,
      amountMinor: order.totalAmountMinor ?? toMinor(order.totalAmount),
      currency: "KES",
      fxRateToKes: USD_TO_KES_RATE,
      idempotencyKey: `${provider}:${order.id}:${attempt}`
    })
    .returning({ id: payments.id, amountMinor: payments.amountMinor });
  if (!row) throw new PaymentError("Payment could not be started.");
  await db.insert(paymentEvents).values({ paymentId: row.id, fromStatus: null, toStatus: "INITIATED", source: "initiate" });
  return row;
}

/** Send the STK prompt. On any failure the payment fails and the order's pieces are released. */
export async function startMpesaPayment(order: OrderRef, phone: string): Promise<{ paymentId: string }> {
  const cfg = mpesaConfigFromEnv();
  if (!cfg) throw new PaymentError("M-Pesa is not available right now.");
  const msisdn = normaliseKenyanMsisdn(phone);
  if (!msisdn) throw new PaymentError("Enter a valid Kenyan mobile number, like 0712 345 678.");
  const p = await newPayment(order, "mpesa", "MPESA");
  await db.update(payments).set({ payerMasked: maskMsisdn(msisdn) }).where(eq(payments.id, p.id));
  try {
    const ref = await stkPush(cfg, { amountMinorKes: p.amountMinor, phone: msisdn, accountReference: `MA${order.id.slice(0, 8)}`, description: "Mkenya Asili" });
    await db.update(payments).set({ providerRef: ref.checkoutRequestId, updatedAt: new Date() }).where(eq(payments.id, p.id));
    await store.applyStatus(p.id, "INITIATED", "PENDING", { source: "initiate", merchantRequestId: ref.merchantRequestId });
    return { paymentId: p.id };
  } catch (e) {
    await store.applyStatus(p.id, "INITIATED", "FAILED", { source: "initiate", reason: e instanceof Error ? e.message : "request failed" });
    throw new PaymentError("We could not send the M-Pesa request. Nothing was charged. Please try again.");
  }
}

/** Create the hosted card page. The shopper is sent to Pesapal; card details never reach this site. */
export async function startCardPayment(order: OrderRef, buyer: { email: string; name: string }): Promise<{ paymentId: string; redirectUrl: string }> {
  const cfg = pesapalConfigFromEnv();
  if (!cfg) throw new PaymentError("Card payment is not available right now.");
  const p = await newPayment(order, "pesapal", "CARD");
  try {
    const r = await submitOrder(cfg, { merchantReference: p.id, amountMinor: p.amountMinor, currency: "KES", description: "Mkenya Asili order", email: buyer.email, firstName: buyer.name.split(" ")[0] });
    await db.update(payments).set({ providerRef: r.orderTrackingId, updatedAt: new Date() }).where(eq(payments.id, p.id));
    await store.applyStatus(p.id, "INITIATED", "PENDING", { source: "initiate" });
    return { paymentId: p.id, redirectUrl: r.redirectUrl };
  } catch (e) {
    await store.applyStatus(p.id, "INITIATED", "FAILED", { source: "initiate", reason: e instanceof Error ? e.message : "request failed" });
    throw new PaymentError("We could not open the card page. Nothing was charged. Please try again.");
  }
}

/**
 * Ask the provider what really happened and apply it. `claimed` is whatever a
 * callback/IPN said — used only to cross-check the amount, never to decide.
 */
export async function verifyPayment(paymentId: string, source: string, claimed?: { amountMinor?: number }): Promise<SettleResult> {
  const [p] = await db.select().from(payments).where(eq(payments.id, paymentId));
  if (!p || !p.providerRef) return { kind: "unknown-payment" };
  const ref = p.providerRef;

  let verify: () => Promise<Verified>;
  if (p.provider === "mpesa") {
    const cfg = mpesaConfigFromEnv();
    if (!cfg) return { kind: "still-pending" };
    verify = async () => {
      const q = await stkQuery(cfg, ref);
      return { state: q.state, amountMinor: q.state === "succeeded" ? claimed?.amountMinor : undefined, currency: undefined, detail: { source, resultCode: q.resultCode, reason: q.description } };
    };
  } else if (p.provider === "pesapal") {
    const cfg = pesapalConfigFromEnv();
    if (!cfg) return { kind: "still-pending" };
    verify = async () => {
      const s = await getStatus(cfg, ref);
      return { state: s.state, amountMinor: s.amountMinor, currency: s.currency, detail: { source, receipt: s.confirmation, reason: s.state } };
    };
  } else return { kind: "unknown-payment" };

  const res = await settle(store, p.provider, ref, verify);
  if (res.kind === "amount-mismatch") {
    await db.insert(paymentEvents).values({ paymentId, fromStatus: p.status, toStatus: p.status, source: "amount-mismatch", detail: JSON.stringify({ expected: p.amountMinor, claimed }) });
  }
  return res;
}

/** Verify, and if there is still no answer after the allowed time, expire the payment and release the pieces. */
export async function expireStale(): Promise<number> {
  let expired = 0;
  for (const provider of ["mpesa", "pesapal"] as const) {
    const cutoff = new Date(Date.now() - PENDING_MINUTES[provider] * 60_000);
    const rows = await db.select({ id: payments.id }).from(payments).where(and(eq(payments.provider, provider), eq(payments.status, "PENDING"), lt(payments.updatedAt, cutoff)));
    for (const r of rows) {
      let res: SettleResult;
      try {
        res = await verifyPayment(r.id, "expiry");
      } catch {
        continue; // provider unreachable: try again later rather than expire blind
      }
      if (res.kind === "still-pending") {
        const ok = await store.applyStatus(r.id, "PENDING", "EXPIRED", { source: "expiry", reason: "No confirmation received in time" });
        if (ok) expired++;
      }
    }
  }
  return expired;
}

/** True the first time a notification is seen; replays return false. */
export async function recordReceipt(provider: string, eventKey: string): Promise<boolean> {
  const rows = await db.insert(webhookReceipts).values({ provider, eventKey: eventKey.slice(0, 200) }).onConflictDoNothing().returning({ id: webhookReceipts.id });
  return rows.length === 1;
}

export async function paymentsForOrder(orderId: string) {
  return db.select().from(payments).where(eq(payments.orderId, orderId)).orderBy(desc(payments.createdAt));
}

export async function noteLateSuccess(paymentId: string, status: string, detail: Record<string, unknown>) {
  await db.insert(paymentEvents).values({ paymentId, fromStatus: status, toStatus: status, source: "late-success", detail: JSON.stringify(detail).slice(0, 2000) });
}

export async function orderOwner(orderId: string) {
  const [row] = await db.select({ userId: orders.userId, status: orders.status }).from(orders).where(eq(orders.id, orderId));
  return row;
}
