"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets } from "@/db/schema";
import { braceletSchema } from "@/lib/validation";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { isCodeTaken } from "@/lib/queries/admin";

/**
 * Pieces — the individually coded, one-off bracelets.
 *
 * The most sensitive record in the console: a piece is a physical object, and
 * its row is what its passport, its stock level and its ownership all resolve
 * against. Editing one by hand can move a price, reassign an edition number or
 * hand a sold piece back to the shop, so each of those is recorded with the row
 * as it stood before.
 */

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
    status: String(formData.get("status") ?? "IN_STOCK")
  });
}

/** Price, code, edition and ownership — the fields with consequences. */
function snapshot(b: typeof bracelets.$inferSelect) {
  return {
    code: b.code,
    status: b.status,
    collection: b.collection,
    editionNumber: b.editionNumber,
    editionSize: b.editionSize,
    priceUSD: b.priceUSD,
    ownerId: b.ownerId,
    designId: b.designId
  };
}

export async function createBraceletAction(formData: FormData) {
  const acting = await assertPermission("products.create");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/bracelets/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  if (await isCodeTaken(parsed.data.code)) {
    redirect(`/admin/bracelets/new?error=${encodeURIComponent(`Bracelet code ${parsed.data.code} is already in use.`)}`);
  }

  const [created] = await db.insert(bracelets).values(parsed.data).returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "bracelet",
    resourceId: created.id,
    action: "create",
    after: snapshot(created)
  });

  revalidatePath("/admin/bracelets");
  revalidatePath("/shop");
  redirect("/admin/bracelets");
}

export async function updateBraceletAction(formData: FormData) {
  const acting = await assertPermission("products.update");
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
  if (!current) redirect("/admin/bracelets?error=That+piece+no+longer+exists.");

  const nextValues = { ...parsed.data } as typeof parsed.data & { ownerId?: string | null };
  // If an admin manually sets status back to IN_STOCK, release any owner so
  // the data stays consistent (an in-stock item shouldn't have an owner).
  if (parsed.data.status === "IN_STOCK" && current.ownerId) {
    nextValues.ownerId = null;
  }

  const [after] = await db
    .update(bracelets)
    .set(nextValues)
    .where(eq(bracelets.id, id))
    .returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "bracelet",
    resourceId: id,
    action: "update",
    before: snapshot(current),
    after: snapshot(after)
  });

  revalidatePath("/admin/bracelets");
  revalidatePath("/shop");
  revalidatePath(`/bracelet/${parsed.data.code}`);
  redirect("/admin/bracelets");
}

export async function deleteBraceletAction(formData: FormData) {
  const acting = await assertPermission("products.delete");
  const id = String(formData.get("id") ?? "");
  const [before] = await db.select().from(bracelets).where(eq(bracelets.id, id)).limit(1);
  if (!before) redirect("/admin/bracelets?error=That+piece+no+longer+exists.");

  try {
    await db.delete(bracelets).where(eq(bracelets.id, id));
  } catch {
    redirect(`/admin/bracelets?error=${encodeURIComponent("Can't delete a bracelet that's part of an existing order.")}`);
  }

  await recordChange({
    actor: auditActor(acting),
    resource: "bracelet",
    resourceId: id,
    action: "delete",
    // The code is the whole identity of a piece, and the passport it was
    // published under disappears with the row — so it is the one field in this
    // snapshot that really must survive the deletion.
    before: snapshot(before)
  });

  revalidatePath("/admin/bracelets");
  revalidatePath("/shop");
  redirect("/admin/bracelets");
}
