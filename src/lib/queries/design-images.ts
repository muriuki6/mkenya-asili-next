import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { designImages, designs } from "@/db/schema";

export type GalleryImage = { id: string; alt: string; width: number; height: number };

/** A design's photographs in order. Deliberately never selects the pixel columns. */
export async function getDesignImages(designId: string): Promise<GalleryImage[]> {
  return db
    .select({ id: designImages.id, alt: designImages.alt, width: designImages.width, height: designImages.height })
    .from(designImages)
    .where(eq(designImages.designId, designId))
    .orderBy(asc(designImages.position));
}

/** Primary image per design slug, for listings. One query for the whole page. */
export async function getPrimaryImagesBySlug(slugs: string[]): Promise<Map<string, { id: string; alt: string }>> {
  const map = new Map<string, { id: string; alt: string }>();
  if (slugs.length === 0) return map;
  const rows = await db
    .select({ slug: designs.slug, id: designImages.id, alt: designImages.alt })
    .from(designImages)
    .innerJoin(designs, eq(designImages.designId, designs.id))
    .where(and(inArray(designs.slug, slugs), eq(designImages.position, 0)));
  for (const r of rows) map.set(r.slug, { id: r.id, alt: r.alt });
  return map;
}

/** Primary image per design id, for admin and account listings. Never selects the pixel columns. */
export async function getPrimaryImageIdsByDesignIds(
  designIds: string[]
): Promise<Map<string, { id: string; alt: string }>> {
  const map = new Map<string, { id: string; alt: string }>();
  if (designIds.length === 0) return map;
  const rows = await db
    .select({ designId: designImages.designId, id: designImages.id, alt: designImages.alt })
    .from(designImages)
    .where(and(inArray(designImages.designId, designIds), eq(designImages.position, 0)));
  for (const r of rows) map.set(r.designId, { id: r.id, alt: r.alt });
  return map;
}
