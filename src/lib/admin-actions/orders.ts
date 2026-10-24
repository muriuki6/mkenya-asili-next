"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { orders, payments } from "@/db/schema";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { releaseOrder } from "@/lib/payments/store-core";

const schema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "PAID", "FULFILLED", "CANCELLED"])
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
    .select({ status: orders.status })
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
  if (parsed.data.status === "CANCELLED" && before.status !== "CANCELLED") {
    // Cancelling returns the pieces to the shop and gives back any discount use, atomically.
    await db.transaction(async (tx) => {
      await releaseOrder(tx as never, parsed.data.id, "order cancelled by an administrator", { adminId: acting.user.id, adminName: acting.user.name, anyOpenStatus: true });
    });
  } else {
    await db.update(orders).set({ status: parsed.data.status }).where(eq(orders.id, parsed.data.id));
  }

  await recordChange({
    actor: auditActor(acting),
    resource: "order",
    resourceId: parsed.data.id,
    action: "update",
    before: { status: before.status },
    after: { status: parsed.data.status }
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.id}`);
  redirect(`/admin/orders/${parsed.data.id}?success=1`);
}
