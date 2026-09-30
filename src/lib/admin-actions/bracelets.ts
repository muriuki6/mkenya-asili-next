"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets } from "@/db/schema";
import { braceletSchema } from "@/lib/validation";
import { assertPermission } from "@/lib/admin/actor";
import { isCodeTaken } from "@/lib/queries/admin";

function parse(formData: FormData) {
  return braceletSchema.safeParse({
    code: String(formData.get("code") ?? ""),
    designId: String(formData.get("designId") ?? ""),
    artisanId: String(formData.get("artisanId") ?? ""),
    communityId: String(formData.get("communityId") ?? ""),
    collection: String(formData.get("collection") ?? "Heritage Collection"),
    editionNumber: String(formData.get("editionNumber") ?? ""),
    editionSize: String(formData.get("editionSize") ?? ""),
    priceUSD: String(formData.get("priceUSD") ?? ""),
    priceKES: String(formData.get("priceKES") ?? ""),
    status: String(formData.get("status") ?? "IN_STOCK")
  });
}

export async function createBraceletAction(formData: FormData) {
  await assertPermission("products.create");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/bracelets/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  if (await isCodeTaken(parsed.data.code)) {
    redirect(`/admin/bracelets/new?error=${encodeURIComponent(`Bracelet code ${parsed.data.code} is already in use.`)}`);
  }

  await db.insert(bracelets).values(parsed.data);
  revalidatePath("/admin/bracelets");
  revalidatePath("/shop");
  redirect("/admin/bracelets");
}

export async function updateBraceletAction(formData: FormData) {
  await assertPermission("products.update");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/bracelets/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }
  if (await isCodeTaken(parsed.data.code, id)) {
    redirect(
      `/admin/bracelets/${id}/edit?error=${encodeURIComponent(`Bracelet code ${parsed.data.code} is already in use.`)}`
    );
  }

  const [current] = await db.select().from(bracelets).where(eq(bracelets.id, id)).limit(1);
  const nextValues = { ...parsed.data } as typeof parsed.data & { ownerId?: string | null };
  // If an admin manually sets status back to IN_STOCK, release any owner so
  // the data stays consistent (an in-stock item shouldn't have an owner).
  if (parsed.data.status === "IN_STOCK" && current?.ownerId) {
    nextValues.ownerId = null;
  }

  await db.update(bracelets).set(nextValues).where(eq(bracelets.id, id));
  revalidatePath("/admin/bracelets");
  revalidatePath("/shop");
  revalidatePath(`/bracelet/${parsed.data.code}`);
  redirect("/admin/bracelets");
}

export async function deleteBraceletAction(formData: FormData) {
  await assertPermission("products.delete");
  const id = String(formData.get("id") ?? "");
  try {
    await db.delete(bracelets).where(eq(bracelets.id, id));
  } catch {
    redirect(`/admin/bracelets?error=${encodeURIComponent("Can't delete a bracelet that's part of an existing order.")}`);
  }
  revalidatePath("/admin/bracelets");
  revalidatePath("/shop");
  redirect("/admin/bracelets");
}
