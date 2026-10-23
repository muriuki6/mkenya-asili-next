"use server";

import { revalidatePath } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { designImages, designs } from "@/db/schema";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import {
  MAX_FULL_BYTES,
  MAX_IMAGES,
  MAX_THUMB_BYTES,
  defaultAlt,
  moveItem,
  readImageDataUrl,
  type ImageResult
} from "@/lib/product-images";

/**
 * Product photographs.
 *
 * Every export re-checks `products.update` on the server and re-validates the
 * image bytes, so none of it depends on the admin UI that calls it. They return
 * a result instead of redirecting so the gallery can update in place.
 */

const fail = (error: string): ImageResult => ({ ok: false, error });

async function guard() {
  try {
    return await assertPermission("products.update");
  } catch {
    return null;
  }
}

const pixels = z.object({
  full: z.string().max(700_000),
  thumb: z.string().max(100_000),
  width: z.number().int().min(1).max(6000),
  height: z.number().int().min(1).max(6000)
});

async function orderedIds(designId: string) {
  const rows = await db
    .select({ id: designImages.id })
    .from(designImages)
    .where(eq(designImages.designId, designId))
    .orderBy(asc(designImages.position));
  return rows.map((r) => r.id);
}

/** Rewrite positions 0..n-1 so the first image is always the primary one. */
async function writeOrder(ids: string[]) {
  for (let i = 0; i < ids.length; i++) {
    await db.update(designImages).set({ position: i }).where(eq(designImages.id, ids[i]));
  }
}

function refresh(designId: string) {
  revalidatePath(`/admin/designs/${designId}/edit`);
  revalidatePath("/admin/designs");
  revalidatePath("/shop");
  revalidatePath("/shop/[code]", "page");
}

function checkPixels(input: z.infer<typeof pixels>) {
  const full = readImageDataUrl(input.full, MAX_FULL_BYTES);
  if (!full.ok) return full;
  const thumb = readImageDataUrl(input.thumb, MAX_THUMB_BYTES);
  if (!thumb.ok) return thumb;
  return { ok: true as const, full, thumb };
}

export async function addDesignImageAction(input: unknown): Promise<ImageResult> {
  const acting = await guard();
  if (!acting) return fail("You do not have permission to manage product photos.");
  const parsed = pixels.extend({ designId: z.string().min(1), alt: z.string().trim().max(160) }).safeParse(input);
  if (!parsed.success) return fail("That photo could not be read. Try another.");
  const d = parsed.data;

  const [design] = await db.select().from(designs).where(eq(designs.id, d.designId)).limit(1);
  if (!design) return fail("That design no longer exists.");
  const existing = await orderedIds(d.designId);
  if (existing.length >= MAX_IMAGES) return fail(`A design can have up to ${MAX_IMAGES} photos. Remove one first.`);

  const px = checkPixels(d);
  if (!px.ok) return fail(px.error);

  const [row] = await db
    .insert(designImages)
    .values({
      designId: d.designId,
      mime: px.full.mime,
      data: px.full.base64,
      thumb: px.thumb.base64,
      width: d.width,
      height: d.height,
      alt: d.alt || defaultAlt(design.name, existing.length),
      position: existing.length
    })
    .returning({ id: designImages.id });

  await recordChange({ actor: auditActor(acting), resource: "design", resourceId: d.designId, action: "image.add", after: { imageId: row.id, position: existing.length } });
  refresh(d.designId);
  return { ok: true };
}

export async function replaceDesignImageAction(input: unknown): Promise<ImageResult> {
  const acting = await guard();
  if (!acting) return fail("You do not have permission to manage product photos.");
  const parsed = pixels.extend({ imageId: z.string().min(1) }).safeParse(input);
  if (!parsed.success) return fail("That photo could not be read. Try another.");
  const d = parsed.data;

  const [old] = await db.select().from(designImages).where(eq(designImages.id, d.imageId)).limit(1);
  if (!old) return fail("That photo no longer exists.");
  const px = checkPixels(d);
  if (!px.ok) return fail(px.error);

  // A new row (and so a new URL) rather than an in-place update, so browsers
  // holding the old immutable copy in cache pick up the replacement.
  await db.transaction(async (tx) => {
    await tx.delete(designImages).where(eq(designImages.id, old.id));
    await tx.insert(designImages).values({
      designId: old.designId,
      mime: px.full.mime,
      data: px.full.base64,
      thumb: px.thumb.base64,
      width: d.width,
      height: d.height,
      alt: old.alt,
      position: old.position
    });
  });

  await recordChange({ actor: auditActor(acting), resource: "design", resourceId: old.designId, action: "image.replace", before: { imageId: old.id } });
  refresh(old.designId);
  return { ok: true };
}

export async function deleteDesignImageAction(imageId: string): Promise<ImageResult> {
  const acting = await guard();
  if (!acting) return fail("You do not have permission to manage product photos.");
  const [row] = await db.select().from(designImages).where(eq(designImages.id, String(imageId))).limit(1);
  if (!row) return fail("That photo was already removed.");

  await db.delete(designImages).where(eq(designImages.id, row.id));
  await writeOrder(await orderedIds(row.designId));

  await recordChange({ actor: auditActor(acting), resource: "design", resourceId: row.designId, action: "image.delete", before: { imageId: row.id, position: row.position } });
  refresh(row.designId);
  return { ok: true };
}

export async function moveDesignImageAction(imageId: string, to: "up" | "down" | "first"): Promise<ImageResult> {
  const acting = await guard();
  if (!acting) return fail("You do not have permission to manage product photos.");
  if (!["up", "down", "first"].includes(to)) return fail("Unknown move.");
  const [row] = await db.select().from(designImages).where(eq(designImages.id, String(imageId))).limit(1);
  if (!row) return fail("That photo no longer exists.");

  await writeOrder(moveItem(await orderedIds(row.designId), row.id, to));

  await recordChange({ actor: auditActor(acting), resource: "design", resourceId: row.designId, action: to === "first" ? "image.primary" : "image.reorder", after: { imageId: row.id } });
  refresh(row.designId);
  return { ok: true };
}

export async function setDesignImageAltAction(imageId: string, alt: string): Promise<ImageResult> {
  const acting = await guard();
  if (!acting) return fail("You do not have permission to manage product photos.");
  const text = z.string().trim().min(1, "Describe what the photo shows.").max(160, "Keep the description under 160 characters.").safeParse(alt);
  if (!text.success) return fail(text.error.issues[0].message);
  const [row] = await db.select().from(designImages).where(eq(designImages.id, String(imageId))).limit(1);
  if (!row) return fail("That photo no longer exists.");

  await db.update(designImages).set({ alt: text.data }).where(eq(designImages.id, row.id));
  refresh(row.designId);
  return { ok: true };
}
