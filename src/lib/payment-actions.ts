"use server";

import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { orders, payments } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { verifyPayment } from "@/lib/payments/service";

export type PaymentView = { orderStatus: string; paymentStatus: string | null; method: string | null; receipt: string | null; failure: string | null };

/** The signed-in customer's own order: re-checks a pending payment with the provider, then reports where it stands. */
export async function checkPaymentAction(orderId: string): Promise<PaymentView | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const order = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, user.id))).get();
  if (!order) return null;
  let pay = await db.select().from(payments).where(eq(payments.orderId, orderId)).orderBy(desc(payments.createdAt)).get();
  if (pay?.status === "PENDING") {
    try {
      await verifyPayment(pay.id, "return");
    } catch (err) {
      console.error("[payments] customer re-check failed", err);
    }
    pay = await db.select().from(payments).where(eq(payments.id, pay.id)).get();
  }
  const fresh = await db.select({ status: orders.status }).from(orders).where(eq(orders.id, orderId)).get();
  return { orderStatus: fresh?.status ?? order.status, paymentStatus: pay?.status ?? null, method: pay?.method ?? null, receipt: pay?.receipt ?? null, failure: pay?.failureReason ?? null };
}
