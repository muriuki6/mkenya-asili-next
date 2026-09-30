"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { impactInitiatives } from "@/db/schema";
import { impactInitiativeSchema } from "@/lib/validation";
import { assertPermission } from "@/lib/admin/actor";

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

export async function createImpactInitiativeAction(formData: FormData) {
  await assertPermission("impact.manage");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/impact/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  await db.insert(impactInitiatives).values(parsed.data);
  revalidatePath("/admin/impact");
  revalidatePath("/impact");
  redirect("/admin/impact");
}

export async function updateImpactInitiativeAction(formData: FormData) {
  await assertPermission("impact.manage");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/impact/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }
  await db.update(impactInitiatives).set(parsed.data).where(eq(impactInitiatives.id, id));
  revalidatePath("/admin/impact");
  revalidatePath("/impact");
  redirect("/admin/impact");
}

export async function deleteImpactInitiativeAction(formData: FormData) {
  await assertPermission("impact.manage");
  const id = String(formData.get("id") ?? "");
  await db.delete(impactInitiatives).where(eq(impactInitiatives.id, id));
  revalidatePath("/admin/impact");
  revalidatePath("/impact");
  redirect("/admin/impact");
}
