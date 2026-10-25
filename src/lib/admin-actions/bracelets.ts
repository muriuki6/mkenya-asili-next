"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets } from "@/db/schema";
import { braceletSchema } from "@/lib/validation";
import { can } from "@/lib/admin/permissions";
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
    status: String(formData.get("status") ?? "IN_STOCK"),
    madeOn: String(formData.get("madeOn") ?? "")
  });
}

/** Noon UTC on the chosen day, so the date reads the same in every time zone. */
function madeOnDate(madeOn: string | undefined) {
  return madeOn ? new Date(`${madeOn}T12:00:00Z`) : undefined;
}

/** Price, code, edition and ownership — the fields with consequences. */
/** Optional attributes. Cost is read only when the actor holds finance.view; otherwise it is left as it is. */
function extras(fd: FormData, canSeeCost: boolean) {
  const n = (k: string) => { const t = String(fd.get(k) ?? "").trim(); return t === "" ? null : Number(t); };
  const t = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
  const out: Record<string, unknown> = {
    compareAtPriceUSD: n("compareAtPriceUSD"),
    size: t("size", 40), material: t("material", 80), dimensions: t("dimensions", 60),
    weightGrams: n("weightGrams") === null ? null : Math.max(0, Math.trunc(n("weightGrams")!))
  };
  if (canSeeCost) out.costUSD = n("costUSD");
  for (const k of ["compareAtPriceUSD", "costUSD"]) if (k in out && out[k] !== null && !(Number(out[k]) >= 0)) out[k] = null;
  return out;
}

function snapshot(b: typeof bracelets.$inferSelect) {
  return {
    code: b.code,
    status: b.status,
    collection: b.collection,
    editionNumber: b.editionNumber,
    editionSize: b.editionSize,
    priceUSD: b.priceUSD,
    compareAtPriceUSD: b.compareAtPriceUSD,
    ownerId: b.ownerId,
    designId: b.designId,
    createdAt: b.createdAt.toISOString()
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

  const { madeOn, ...fields } = parsed.data;
  const [created] = await db
    .insert(bracelets)
    .values({ ...fields, ...(madeOnDate(madeOn) ? { createdAt: madeOnDate(madeOn)! } : {}), ...extras(formData, can(acting.roles, "finance.view")) })
    .returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "bracelet",
    resourceId: created.id,
    action: "create",
    after: snapshot(created)
  });

  revalidatePath("/admin/bracelets");
  revalidatePath("/shop");
  revalidatePath(`/story/${created.code}`, "layout");
  redirect(`/admin/bracelets/${created.id}/edit?saved=1`);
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

  const { madeOn, ...fields } = parsed.data;
  const nextValues = { ...fields, ...extras(formData, can(acting.roles, "finance.view")) } as typeof fields & { ownerId?: string | null; createdAt?: Date };
  // Only move the date when the day actually changed, so saving other fields never rewrites the time of day.
  if (madeOn && madeOn !== current.createdAt.toISOString().slice(0, 10)) nextValues.createdAt = madeOnDate(madeOn);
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
  revalidatePath(`/story/${parsed.data.code}`, "layout");
  if (current.code !== parsed.data.code) revalidatePath(`/story/${current.code}`, "layout");
  redirect(`/admin/bracelets/${id}/edit?saved=1`);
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
