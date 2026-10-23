import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { payments, orders } from "@/db/schema";
import { requireUser } from "@/lib/guard";
import { verifyPayment } from "@/lib/payments/service";

export const metadata: Metadata = { title: "Confirming your payment" };
export const dynamic = "force-dynamic";

/**
 * Where the card page sends the shopper back. Arriving here proves nothing: the
 * page asks the provider what happened and shows that. A redirect alone never
 * marks an order paid.
 */
export default async function CheckoutReturn({ searchParams }: { searchParams: { OrderTrackingId?: string } }) {
  const user = await requireUser("/checkout/return");
  const tracking = searchParams.OrderTrackingId ?? "";
  const p = tracking ? await db.select().from(payments).where(eq(payments.providerRef, tracking)).get() : undefined;
  if (!p) redirect("/account/orders");
  const o = await db.select({ userId: orders.userId }).from(orders).where(eq(orders.id, p.orderId)).get();
  if (!o || o.userId !== user.id) redirect("/account/orders");
  try {
    await verifyPayment(p.id, "return");
  } catch (err) {
    console.error("[payments] return verification failed", err);
  }
  redirect(`/account/orders/${p.orderId}`);
}
