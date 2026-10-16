"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { impactInitiatives } from "@/db/schema";
import { impactInitiativeSchema } from "@/lib/validation";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";

/**
 * Impact initiatives.
 *
 * The amount on an initiative is published verbatim on the public impact page,
 * so a change to it is a change to a published number. Recording the figure
 * before and after is what makes "we said KSh 200,000 and then it showed
 * KSh 400,000" answerable rather than arguable.
 */

function parse(formData: FormData) {
  const parsed = impactInitiativeSchema.safeParse({
    communityId: String(formData.get("communityId") ?? ""),
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    partner: String(formData.get("partner") ?? ""),
    status: String(formData.get("status") ?? "PLANNING"),
    targetDate: String(formData.get("targetDate") ?? ""),
    amountUSD: String(formData.get("amountUSD") ?? "0")
  });
  if (!parsed.success) return parsed;
  return {
    success: true as const,
    data: { ...parsed.data, targetDate: new Date(parsed.data.targetDate) }
  };
}

function snapshot(i: typeof impactInitiatives.$inferSelect) {
  return {
    title: i.title,
    status: i.status,
    amountUSD: i.amountUSD,
    partner: i.partner,
    communityId: i.communityId
  };
}

export async function createImpactInitiativeAction(formData: FormData) {
  const acting = await assertPermission("impact.manage");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/impact/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  const [created] = await db.insert(impactInitiatives).values(parsed.data).returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "impact_initiative",
    resourceId: created.id,
    action: "create",
    after: snapshot(created)
  });

  revalidatePath("/admin/impact");
  revalidatePath("/impact");
  redirect("/admin/impact");
}

export async function updateImpactInitiativeAction(formData: FormData) {
  const acting = await assertPermission("impact.manage");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/impact/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }
  const [before] = await db
    .select()
    .from(impactInitiatives)
    .where(eq(impactInitiatives.id, id))
    .limit(1);
  if (!before) redirect("/admin/impact?error=That+initiative+no+longer+exists.");

  const [after] = await db
    .update(impactInitiatives)
    .set(parsed.data)
    .where(eq(impactInitiatives.id, id))
    .returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "impact_initiative",
    resourceId: id,
    action: "update",
    before: snapshot(before),
    after: snapshot(after)
  });

  revalidatePath("/admin/impact");
  revalidatePath("/impact");
  redirect("/admin/impact");
}

export async function deleteImpactInitiativeAction(formData: FormData) {
  const acting = await assertPermission("impact.manage");
  const id = String(formData.get("id") ?? "");
  const [before] = await db
    .select()
    .from(impactInitiatives)
    .where(eq(impactInitiatives.id, id))
    .limit(1);
  if (!before) redirect("/admin/impact?error=That+initiative+no+longer+exists.");

  await db.delete(impactInitiatives).where(eq(impactInitiatives.id, id));

  await recordChange({
    actor: auditActor(acting),
    resource: "impact_initiative",
    resourceId: id,
    action: "delete",
    before: snapshot(before)
  });

  revalidatePath("/admin/impact");
  revalidatePath("/impact");
  redirect("/admin/impact");
}
