"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { orders } from "@/db/schema";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";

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

  await db.update(orders).set({ status: parsed.data.status }).where(eq(orders.id, parsed.data.id));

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
