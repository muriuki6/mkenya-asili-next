"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { orders, orderTracking, payments } from "@/db/schema";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { applyOrderPaid, releaseOrder } from "@/lib/payments/store-core";
import { notify } from "@/lib/notify";

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "PAID", "FULFILLED", "CANCELLED"])
});

const trackingSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PROCESSING", "READY_FOR_DISPATCH", "SHIPPED", "DELIVERED"]),
  notes: z.string().trim().max(500),
  carrier: z.string().trim().max(100),
  trackingNumber: z.string().trim().max(120)
});

/**
 * Order status.
 *
 * A status change is the one thing an administrator does that the customer
 * sees, and `CANCELLED` in particular is a claim that an order will not be
 * fulfilled. It is recorded with the status it replaced, because "who marked
 * this cancelled" is the question the trail is asked most often.
 *
 * The status is not free text: it is validated against the same four values the
 * order table holds, so a tampered form is refused rather than written.
 */
export async function updateOrderStatusAction(formData: FormData) {
  const acting = await assertPermission("orders.update");
  const parsed = schema.safeParse({
    id: String(formData.get("id") ?? ""),
    status: String(formData.get("status") ?? "")
  });
  if (!parsed.success) redirect("/admin/orders");

  const [before] = await db
    .select({ status: orders.status, userId: orders.userId, orderRef: orders.orderRef })
    .from(orders)
    .where(eq(orders.id, parsed.data.id))
    .limit(1);
  if (!before) redirect(`/admin/orders?error=That+order+no+longer+exists.`);

  // Payment guard. An order with online payments can only be PAID/FULFILLED
  // if the provider confirmed a payment, and its status is frozen while a
  // payment is still in flight. Orders with no payment rows (legacy, arranged
  // directly) behave as before.
  const pays = await db.select({ status: payments.status }).from(payments).where(eq(payments.orderId, parsed.data.id));
  if (pays.length > 0 && parsed.data.status !== before.status) {
    const back = (m: string) => redirect(`/admin/orders/${parsed.data.id}?error=${encodeURIComponent(m)}`);
    if (pays.some((p) => p.status === "PENDING" || p.status === "INITIATED")) back("A payment is still in progress for this order. Wait for the provider’s answer.");
    if ((parsed.data.status === "PAID" || parsed.data.status === "FULFILLED") && !pays.some((p) => p.status === "SUCCEEDED")) back("No confirmed payment exists for this order, so it cannot be marked paid or fulfilled.");
  }

  if (before.status === "CANCELLED" && parsed.data.status !== "CANCELLED") {
    redirect(`/admin/orders/${parsed.data.id}?error=${encodeURIComponent("A cancelled order can't be reopened; its pieces went back on sale. Place a new order instead.")}`);
  }
  if (parsed.data.status === "PENDING" && before.status !== "PENDING") {
    redirect(`/admin/orders/${parsed.data.id}?error=${encodeURIComponent("An order cannot move backwards to pending.")}`);
  }
  if (parsed.data.status === "PAID" && before.status !== "PENDING" && before.status !== "PAID") {
    redirect(`/admin/orders/${parsed.data.id}?error=${encodeURIComponent("A fulfilled or cancelled order cannot return to paid.")}`);
  }
  if (parsed.data.status === "FULFILLED" && before.status !== "PAID" && before.status !== "FULFILLED") {
    redirect(`/admin/orders/${parsed.data.id}?error=${encodeURIComponent("Confirm payment before marking this order fulfilled.")}`);
  }
  if (parsed.data.status === "CANCELLED" && (before.status === "PAID" || before.status === "FULFILLED")) {
    redirect(`/admin/orders/${parsed.data.id}?error=${encodeURIComponent("Use the returns and refund workflow for a paid order. Cancelling it here would incorrectly release sold inventory.")}`);
  }
  if (parsed.data.status === "CANCELLED" && before.status !== "CANCELLED") {
    // Cancelling returns the pieces to the shop and gives back any discount use, atomically.
    await db.transaction(async (tx) => {
      await releaseOrder(tx as never, parsed.data.id, "order cancelled by an administrator", { adminId: acting.user.id, adminName: acting.user.name, anyOpenStatus: true });
    });
  } else {
    await db.transaction(async (tx) => {
      if (parsed.data.status === "PAID" && before.status === "PENDING") {
        await applyOrderPaid(tx as never, parsed.data.id);
      } else {
        await tx.update(orders).set({ status: parsed.data.status, updatedAt: new Date() }).where(eq(orders.id, parsed.data.id));
        if (parsed.data.status === "FULFILLED" && before.status !== "FULFILLED") {
          await tx.insert(orderTracking).values({ orderId: parsed.data.id, status: "DELIVERED", notes: "Marked delivered by an administrator", createdBy: acting.user.id, createdByName: acting.user.name });
        }
      }
    });
  }

  await recordChange({
    actor: auditActor(acting),
    resource: "order",
    resourceId: parsed.data.id,
    action: "update",
    before: { status: before.status },
    after: { status: parsed.data.status }
  });

  if (before.status !== parsed.data.status && parsed.data.status !== "PAID") {
    await notify({
      userId: before.userId,
      type: "ORDER",
      title: parsed.data.status === "CANCELLED" ? "Order cancelled" : parsed.data.status === "FULFILLED" ? "Order delivered" : "Order updated",
      body: `Order ${before.orderRef ?? parsed.data.id.slice(0, 8)} is now ${parsed.data.status.toLowerCase()}.`
    });
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.id}`);
  redirect(`/admin/orders/${parsed.data.id}?success=1`);
}

/** Record a real internal fulfilment milestone. Carrier details are optional
 * and are only stored when the team has actually received them. */
export async function updateOrderTrackingAction(formData: FormData) {
  const acting = await assertPermission("orders.update");
  const parsed = trackingSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    status: String(formData.get("status") ?? ""),
    notes: String(formData.get("notes") ?? ""),
    carrier: String(formData.get("carrier") ?? ""),
    trackingNumber: String(formData.get("trackingNumber") ?? "")
  });
  if (!parsed.success) redirect(`/admin/orders/${String(formData.get("id") ?? "")}?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the tracking update.")}`);
  const back = (message: string): never => redirect(`/admin/orders/${parsed.data.id}?error=${encodeURIComponent(message)}`);
  const [order] = await db.select().from(orders).where(eq(orders.id, parsed.data.id)).limit(1);
  if (!order) back("That order no longer exists.");
  if (order.status === "CANCELLED") back("Cancelled orders cannot receive dispatch updates.");
  if (!order.paidAt) back("Confirm payment before processing or dispatching this order.");

  const [latest] = await db.select({ status: orderTracking.status }).from(orderTracking)
    .where(eq(orderTracking.orderId, order.id)).orderBy(desc(orderTracking.createdAt)).limit(1);
  const current = latest?.status ?? "CONFIRMED";
  const next: Record<string, string> = { CONFIRMED: "PROCESSING", PROCESSING: "READY_FOR_DISPATCH", READY_FOR_DISPATCH: "SHIPPED", SHIPPED: "DELIVERED" };
  if (next[current] !== parsed.data.status) back(`Move the order forward from ${current.toLowerCase()} to the next fulfilment step.`);
  if (parsed.data.status === "SHIPPED" && (!parsed.data.carrier || !parsed.data.trackingNumber)) back("Enter the carrier and tracking reference supplied for this dispatch.");

  await db.transaction(async (tx) => {
    await tx.insert(orderTracking).values({
      orderId: order.id,
      status: parsed.data.status,
      notes: parsed.data.notes || null,
      carrier: parsed.data.carrier || null,
      trackingNumber: parsed.data.trackingNumber || null,
      createdBy: acting.user.id,
      createdByName: acting.user.name
    });
    if (parsed.data.status === "DELIVERED") {
      await tx.update(orders).set({ status: "FULFILLED", updatedAt: new Date() }).where(eq(orders.id, order.id));
    }
  });
  await recordChange({ actor: auditActor(acting), resource: "order", resourceId: order.id, action: "tracking", before: { status: current }, after: parsed.data });
  await notify({ userId: order.userId, type: "ORDER", title: "Order update", body: `Order ${order.orderRef ?? order.id.slice(0, 8)} is now ${parsed.data.status.toLowerCase().replaceAll("_", " ")}.` });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${order.id}`);
  revalidatePath(`/account/orders/${order.id}`);
  redirect(`/admin/orders/${order.id}?success=1`);
}

/** Explicitly reconcile payments arranged outside the online gateways. This
 * also lets an admin attest to legacy PAID orders that predate `paidAt`. */
export async function confirmArrangedPaymentAction(formData: FormData) {
  const acting = await assertPermission("orders.update");
  const id = String(formData.get("id") ?? "");
  if (!z.string().min(1).safeParse(id).success) redirect("/admin/orders");
  const back = (message: string): never => redirect(`/admin/orders/${id}?error=${encodeURIComponent(message)}`);
  const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  if (!order) back("That order no longer exists.");
  if (order.paidAt) back("Payment is already confirmed.");
  if (order.status !== "PENDING" && order.status !== "PAID") back("This order cannot accept a manual payment confirmation.");
  const existingPayments = await db.select({ id: payments.id }).from(payments).where(eq(payments.orderId, id));
  if (existingPayments.length) back("An online payment attempt exists. Wait for provider verification instead.");

  await db.transaction(async (tx) => {
    if (order.status === "PENDING") await applyOrderPaid(tx as never, id);
    else await tx.update(orders).set({ paidAt: new Date(), updatedAt: new Date() }).where(eq(orders.id, id));
  });
  await recordChange({ actor: auditActor(acting), resource: "order", resourceId: id, action: "confirm-payment", before: { paidAt: null }, after: { paidAt: new Date().toISOString(), method: "arranged-directly" } });
  if (order.status === "PAID") await notify({ userId: order.userId, type: "ORDER", title: "Payment confirmed", body: `Payment for order ${order.orderRef ?? id.slice(0, 8)} is confirmed.` });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath(`/account/orders/${id}`);
  redirect(`/admin/orders/${id}?success=1`);
}
