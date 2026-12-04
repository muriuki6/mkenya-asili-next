import { and, eq, sql } from "drizzle-orm";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "@/db/schema";
import { withBusyRetry } from "@/db/retry";
import { bracelets, discountCodes, inventoryMovements, ledgerEntries, orderItems, orders, orderTracking, paymentEvents, payments, notifications } from "@/db/schema";
import { splitAmount } from "@/lib/money";
import type { PaymentRecord, PaymentStore } from "./settle";
import type { PaymentStatus } from "./status";

export type Db = LibSQLDatabase<typeof schema>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/** Keys that must never be written into a payment event. */
const SECRET_KEYS = /pass|secret|token|key|pin|cvv|card/i;
function redact(d: Record<string, unknown>): string {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(d)) out[k] = SECRET_KEYS.test(k) ? "[redacted]" : v;
  return JSON.stringify(out).slice(0, 4000);
}

/**
 * An order whose payment SUCCEEDED becomes PAID: the order moves from PENDING,
 * the pieces become the buyer's, and the impact ledger is written — all in the
 * caller's transaction, so money, ownership and ledger agree.
 * Nothing is written for an order that is not PENDING (idempotent).
 */
export async function applyOrderPaid(tx: Tx, orderId: string): Promise<void> {
  const [order] = await tx.select().from(orders).where(eq(orders.id, orderId));
  if (!order || order.status !== "PENDING") return;
  const now = new Date();
  await tx.update(orders).set({ status: "PAID", paidAt: now, updatedAt: now }).where(eq(orders.id, orderId));
  await tx.insert(orderTracking).values({ orderId, status: "CONFIRMED", notes: "Payment confirmed" });
  const items = await tx
    .select({ itemId: orderItems.id, braceletId: orderItems.braceletId, priceUSD: sql<number>`coalesce(${orderItems.unitPriceUSD}, ${bracelets.priceUSD})` })
    .from(orderItems)
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .where(eq(orderItems.orderId, orderId));
  // A discount lowers what was actually paid for the pieces; the ledger follows the money.
  const paidShare = order.subtotalAmount && order.subtotalAmount > 0 ? (order.subtotalAmount - order.discountAmount) / order.subtotalAmount : 1;
  for (const it of items) {
    await tx.update(bracelets).set({ ownerId: order.userId }).where(eq(bracelets.id, it.braceletId));
    const split = splitAmount(it.priceUSD * paidShare);
    await tx.insert(ledgerEntries)
      .values([
        { orderItemId: it.itemId, bucket: "ARTISAN", amountUSD: split.ARTISAN },
        { orderItemId: it.itemId, bucket: "PLATFORM", amountUSD: split.PLATFORM },
        { orderItemId: it.itemId, bucket: "COMMUNITY", amountUSD: split.COMMUNITY }
      ]);
  }
  await tx.insert(notifications).values({ userId: order.userId, type: "ORDER", title: "Payment confirmed", body: `Payment for order ${order.orderRef ?? order.id.slice(0, 8)} is confirmed.` });
}

/**
 * A payment that can no longer succeed returns the pieces to the shop and
 * cancels the order. Only touches an order still PENDING, so a paid order is
 * never released by a late failure message.
 */
export async function releaseOrder(
  tx: Tx,
  orderId: string,
  reason: string,
  by: { adminId: string | null; adminName: string; anyOpenStatus?: boolean } = { adminId: null, adminName: "Checkout" }
): Promise<void> {
  const [order] = await tx.select().from(orders).where(eq(orders.id, orderId));
  if (!order) return;
  // Automatic release only touches PENDING orders; an administrator's cancellation may also cancel PAID ones.
  if (order.status === "CANCELLED") return;
  if (order.status !== "PENDING" && !by.anyOpenStatus) return;
  await tx.update(orders).set({ status: "CANCELLED", updatedAt: new Date() }).where(eq(orders.id, orderId));
  await tx.insert(orderTracking).values({ orderId, status: "CANCELLED", notes: reason, createdBy: by.adminId, createdByName: by.adminName });
  // An unpaid order gives its discount use back.
  if (order.discountCode) {
    await tx.update(discountCodes).set({ usedCount: sql`max(${discountCodes.usedCount} - 1, 0)` }).where(eq(discountCodes.code, order.discountCode));
  }
  const items = await tx
    .select({ braceletId: orderItems.braceletId, designId: bracelets.designId })
    .from(orderItems)
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .where(eq(orderItems.orderId, orderId));
  const perDesign = new Map<string, number>();
  for (const it of items) {
    // Only a piece still SOLD returns to the shop; an ACTIVATED piece is in someone's hands.
    const back = await tx.update(bracelets).set({ status: "IN_STOCK", ownerId: null }).where(and(eq(bracelets.id, it.braceletId), eq(bracelets.status, "SOLD"))).returning({ id: bracelets.id });
    if (back.length) perDesign.set(it.designId, (perDesign.get(it.designId) ?? 0) + 1);
  }
  for (const [designId, n] of perDesign) {
    const [now] = await tx
      .select({ n: sql<number>`count(*)` })
      .from(bracelets)
      .where(and(eq(bracelets.designId, designId), eq(bracelets.status, "IN_STOCK")));
    const after = Number(now?.n ?? 0);
    await tx.insert(inventoryMovements)
      .values({ designId, change: n, previousQty: after - n, newQty: after, source: "ADJUSTMENT", reason: `Released: ${reason}`, adminId: by.adminId, adminName: by.adminName });
  }
}

export function makePaymentStore(db: Db): PaymentStore {
  return {
    async findByProviderRef(provider, ref): Promise<PaymentRecord | null> {
      const [p] = await db.select().from(payments).where(and(eq(payments.provider, provider), eq(payments.providerRef, ref)));
      if (!p) return null;
      return { id: p.id, provider: p.provider, providerRef: p.providerRef ?? ref, status: p.status, amountMinor: p.amountMinor, currency: p.currency };
    },

    async applyStatus(id: string, from: PaymentStatus, to: PaymentStatus, detail: Record<string, unknown>): Promise<boolean> {
      return withBusyRetry(() => db.transaction(async (tx) => {
        const [row] = await tx.select().from(payments).where(eq(payments.id, id));
        if (!row) return false;
        const receipt = typeof detail.receipt === "string" ? detail.receipt : undefined;
        const reason = typeof detail.reason === "string" ? detail.reason : undefined;
        // The WHERE on `from` makes this a compare-and-swap: of two racing
        // callbacks only one changes the row; the other sees 0 rows changed.
        const changed = await tx
          .update(payments)
          .set({ status: to, updatedAt: new Date(), ...(receipt ? { receipt } : {}), ...(reason && to !== "SUCCEEDED" ? { failureReason: reason.slice(0, 300) } : {}) })
          .where(and(eq(payments.id, id), eq(payments.status, from)))
          .returning({ id: payments.id });
        if (changed.length !== 1) return false;
        await tx.insert(paymentEvents)
          .values({ paymentId: id, fromStatus: from, toStatus: to, source: typeof detail.source === "string" ? detail.source : "provider-query", detail: redact(detail) });
        if (to === "SUCCEEDED") await applyOrderPaid(tx, row.orderId);
        else if (to === "FAILED" || to === "CANCELLED" || to === "EXPIRED") await releaseOrder(tx, row.orderId, `payment ${to.toLowerCase()}`);
        return true;
      }));
    }
  };
}
