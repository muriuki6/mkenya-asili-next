"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { payments, refunds, paymentEvents } from "@/db/schema";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { verifyPayment } from "@/lib/payments/service";
import { toMinor } from "@/lib/payments/money";

/**
 * Ask the provider again. This can move a payment forward only if the provider
 * itself says so — there is deliberately no action that sets a status by hand.
 */
export async function reverifyPaymentAction(formData: FormData) {
  const acting = await assertPermission("payments.verify");
  const id = String(formData.get("id") ?? "");
  const [p] = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  if (!p) redirect("/admin/payments");
  let note = "unchanged";
  try {
    const res = await verifyPayment(id, `admin:${acting.user.id}`);
    note = res.kind;
  } catch {
    note = "provider-unreachable";
  }
  await recordChange({ actor: auditActor(acting), resource: "payment", resourceId: id, action: "reverify", before: { status: p.status }, after: { result: note } });
  revalidatePath(`/admin/payments/${id}`);
  redirect(`/admin/payments/${id}?checked=${encodeURIComponent(note)}`);
}

const refundSchema = z.object({
  id: z.string().min(1),
  amount: z.coerce.number().positive().max(10_000_000),
  reason: z.string().trim().min(5, "Give a reason of at least a few words.").max(500),
  providerRef: z.string().trim().max(100).optional()
});

/**
 * Record a refund that has ALREADY been paid out to the customer (by M-Pesa
 * reversal or card dashboard). This writes the record only; it never moves
 * money. Automated provider refunds are not connected.
 */
export async function recordRefundAction(formData: FormData) {
  const acting = await assertPermission("payments.refund");
  const parsed = refundSchema.safeParse({
    id: formData.get("id"),
    amount: formData.get("amount"),
    reason: formData.get("reason"),
    providerRef: formData.get("providerRef") || undefined
  });
  const back = (m: string) => redirect(`/admin/payments/${String(formData.get("id") ?? "")}?error=${encodeURIComponent(m)}`);
  if (!parsed.success) return back(parsed.error.issues[0]?.message ?? "Check the refund details.");
  const [p] = await db.select().from(payments).where(eq(payments.id, parsed.data.id)).limit(1);
  if (!p) redirect("/admin/payments");
  if (p.status !== "SUCCEEDED") return back("Only a payment that succeeded can be refunded.");
  const minor = toMinor(parsed.data.amount);
  const [{ done }] = await db.select({ done: sql<number>`coalesce(sum(${refunds.amountMinor}),0)` }).from(refunds).where(eq(refunds.paymentId, p.id));
  if (minor + Number(done) > p.amountMinor) return back("That would refund more than was paid.");
  const row = await db.insert(refunds).values({ paymentId: p.id, amountMinor: minor, status: "COMPLETED", reason: parsed.data.reason, requestedBy: acting.user.id, providerRef: parsed.data.providerRef ?? null }).returning({ id: refunds.id }).get();
  await db.insert(paymentEvents).values({ paymentId: p.id, fromStatus: p.status, toStatus: p.status, source: "refund-recorded", detail: JSON.stringify({ refundId: row.id, amountMinor: minor }) }).run();
  await recordChange({ actor: auditActor(acting), resource: "payment", resourceId: p.id, action: "refund.record", after: { amountMinor: minor, reason: parsed.data.reason } });
  revalidatePath(`/admin/payments/${p.id}`);
  redirect(`/admin/payments/${p.id}?success=1`);
}
