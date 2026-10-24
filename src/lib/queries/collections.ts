import { designLive } from "@/lib/catalogue";
import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, categories, collections, designImages, designs } from "@/db/schema";

/**
 * Collections and categories, read side.
 *
 * Both are managed names that pieces (`bracelets.collection`) and designs
 * (`designs.category`) already carry. A card here is the managed row plus what
 * the catalogue says about it right now: how many pieces are on sale, the
 * colourways inside it (which become its bead ring), and a cover photograph.
 * The cover is the one the admin chose, otherwise the first photographed design
 * inside it. Counts only include pieces still on sale.
 */

export type Kind = "collection" | "category";

export type TaxonomyCard = {
  id: string;
  slug: string;
  label: string;
  description: string;
  featured: boolean;
  pieceCount: number;
  designCount: number;
  colors: string[];
  coverImageId: string | null;
};

type Row = { id: string; slug: string; label: string; description: string; featured: boolean; coverImageId: string | null };

async function stats(kind: Kind, keys: string[]) {
  const out = new Map<string, { pieces: number; designs: Set<string>; colors: string[]; image: string | null }>();
  if (keys.length === 0) return out;
  const keyCol = kind === "collection" ? bracelets.collection : designs.category;

  const rows = await db
    .select({
      key: keyCol,
      designId: designs.id,
      colors: designs.colors,
      imageId: designImages.id,
      pieces: sql<number>`count(${bracelets.id})`
    })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .leftJoin(designImages, and(eq(designImages.designId, designs.id), eq(designImages.position, 0)))
    .where(and(eq(bracelets.status, "IN_STOCK"), designLive(), inArray(keyCol, keys)))
    .groupBy(keyCol, designs.id, designImages.id)
    .orderBy(asc(designs.name));

  for (const r of rows) {
    const s = out.get(r.key) ?? { pieces: 0, designs: new Set<string>(), colors: [], image: null };
    s.pieces += Number(r.pieces);
    s.designs.add(r.designId);
    if (s.colors.length < 4 && !s.colors.includes(r.colors)) s.colors.push(r.colors);
    if (!s.image && r.imageId) s.image = r.imageId;
    out.set(r.key, s);
  }
  return out;
}

async function cards(kind: Kind, base: Row[]): Promise<TaxonomyCard[]> {
  const s = await stats(kind, base.map((b) => b.label));
  return base.map((b) => {
    const st = s.get(b.label);
    return {
      ...b,
      pieceCount: st?.pieces ?? 0,
      designCount: st?.designs.size ?? 0,
      colors: st?.colors ?? [],
      coverImageId: b.coverImageId ?? st?.image ?? null
    };
  });
}

export async function listPublishedCollections(): Promise<TaxonomyCard[]> {
  const rows = await db
    .select()
    .from(collections)
    .where(eq(collections.status, "PUBLISHED"))
    .orderBy(asc(collections.position), asc(collections.title));
  return cards("collection", rows.map((r) => ({ id: r.id, slug: r.slug, label: r.title, description: r.description, featured: r.featured, coverImageId: r.coverImageId })));
}

export async function getPublishedCollection(slug: string): Promise<TaxonomyCard | null> {
  const [row] = await db.select().from(collections).where(and(eq(collections.slug, slug), eq(collections.status, "PUBLISHED"))).limit(1);
  if (!row) return null;
  const [card] = await cards("collection", [{ id: row.id, slug: row.slug, label: row.title, description: row.description, featured: row.featured, coverImageId: row.coverImageId }]);
  return card;
}

export async function listPublishedCategories(): Promise<TaxonomyCard[]> {
  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.status, "PUBLISHED"))
    .orderBy(asc(categories.position), asc(categories.name));
  return cards("category", rows.map((r) => ({ id: r.id, slug: r.slug, label: r.name, description: r.description, featured: false, coverImageId: r.coverImageId })));
}

/** Names for the shop filter and the header menu: published ones only. */
export async function publishedCollectionTitles(): Promise<string[]> {
  const rows = await db.select({ t: collections.title }).from(collections).where(eq(collections.status, "PUBLISHED")).orderBy(asc(collections.position), asc(collections.title));
  return rows.map((r) => r.t);
}

export async function publishedCategoryNames(): Promise<string[]> {
  const rows = await db.select({ n: categories.name }).from(categories).where(eq(categories.status, "PUBLISHED")).orderBy(asc(categories.position), asc(categories.name));
  return rows.map((r) => r.n);
}

/* ---------------------------------------------------------------- admin */

export type AdminRow = {
  id: string;
  slug: string;
  label: string;
  description: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  featured: boolean;
  position: number;
  coverImageId: string | null;
  designCount: number;
  pieceCount: number;
};

/** Every collection or category, any status, with how much of the catalogue is in it. */
export async function listAdminTaxonomy(kind: Kind): Promise<AdminRow[]> {
  const rows =
    kind === "collection"
      ? (await db.select().from(collections).orderBy(asc(collections.position), asc(collections.title))).map((r) => ({ id: r.id, slug: r.slug, label: r.title, description: r.description, status: r.status, featured: r.featured, position: r.position, coverImageId: r.coverImageId }))
      : (await db.select().from(categories).orderBy(asc(categories.position), asc(categories.name))).map((r) => ({ id: r.id, slug: r.slug, label: r.name, description: r.description, status: r.status, featured: false, position: r.position, coverImageId: r.coverImageId }));

  const keyCol = kind === "collection" ? bracelets.collection : designs.category;
  const counts = await db
    .select({ key: keyCol, pieces: sql<number>`count(${bracelets.id})`, designs: sql<number>`count(distinct ${designs.id})` })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .groupBy(keyCol);
  const byKey = new Map(counts.map((c) => [c.key, c]));

  return rows.map((r) => ({
    ...r,
    designCount: Number(byKey.get(r.label)?.designs ?? 0),
    pieceCount: Number(byKey.get(r.label)?.pieces ?? 0)
  }));
}

export async function getAdminTaxonomy(kind: Kind, id: string): Promise<AdminRow | null> {
  return (await listAdminTaxonomy(kind)).find((r) => r.id === id) ?? null;
}

export type PickerDesign = { id: string; name: string; colors: string; collection: string; category: string; imageId: string | null };

/** Every design with where it sits now, for the "pieces in this collection" checklist. */
export async function listPickerDesigns(): Promise<PickerDesign[]> {
  return db
    .select({
      id: designs.id,
      name: designs.name,
      colors: designs.colors,
      category: designs.category,
      collection: sql<string>`coalesce(min(${bracelets.collection}), '')`,
      imageId: designImages.id
    })
    .from(designs)
    .leftJoin(bracelets, eq(bracelets.designId, designs.id))
    .leftJoin(designImages, and(eq(designImages.designId, designs.id), eq(designImages.position, 0)))
    .groupBy(designs.id, designImages.id)
    .orderBy(asc(designs.name));
}

/** Every photograph of the given designs, as candidates for a cover. */
export async function listCoverCandidates(designIds: string[]) {
  if (designIds.length === 0) return [];
  return db
    .select({ id: designImages.id, alt: designImages.alt, designName: designs.name })
    .from(designImages)
    .innerJoin(designs, eq(designImages.designId, designs.id))
    .where(inArray(designImages.designId, designIds))
    .orderBy(asc(designs.name), asc(designImages.position))
    .limit(48);
}

/** Names an admin can assign right now: everything not archived. */
export async function assignableNames(kind: Kind): Promise<string[]> {
  return (await listAdminTaxonomy(kind)).filter((r) => r.status !== "ARCHIVED").map((r) => r.label);
}
