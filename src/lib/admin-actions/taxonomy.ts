"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { bracelets, categories, collections, designImages, designs } from "@/db/schema";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { slugify } from "@/lib/slug";

/**
 * Collections and categories, write side.
 *
 * Both are names that pieces and designs already carry, so membership is kept
 * by rewriting those names, and a rename rewrites them too. Each save is one
 * single transaction,
 * after a server-side permission check that does not depend on the screen that
 * posted the form. Nothing is hard-deleted: archiving hides it from the public
 * site and keeps its pieces and history.
 */

type Kind = "collection" | "category";
const STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

const shared = z.object({
  description: z.string().trim().max(600, "Keep the description under 600 characters."),
  status: z.enum(STATUSES),
  position: z.coerce.number().int().min(0).max(999),
  coverImageId: z.string().trim().transform((v) => v || null),
  designIds: z.array(z.string().min(1)).max(500)
});
const collectionSchema = shared.extend({
  title: z.string().trim().min(2, "Give the collection a name.").max(80, "Keep the name under 80 characters."),
  featured: z.boolean()
});
const categorySchema = shared.extend({
  name: z.string().trim().min(2, "Give the category a name.").max(60, "Keep the name under 60 characters.")
});

const base = (k: Kind) => (k === "collection" ? "/admin/collections" : "/admin/categories");

function fail(k: Kind, where: string, message: string): never {
  redirect(`${where}${where.includes("?") ? "&" : "?"}error=${encodeURIComponent(message)}`);
}

function refresh(k: Kind, slug?: string) {
  revalidatePath(base(k));
  revalidatePath("/shop");
  revalidatePath("/collections");
  if (slug) revalidatePath(`/collections/${slug}`);
  revalidatePath("/", "layout");
}

function read(fd: FormData, k: Kind) {
  return (k === "collection" ? collectionSchema : categorySchema).safeParse({
    ...(k === "collection" ? { title: String(fd.get("title") ?? ""), featured: fd.get("featured") === "on" } : { name: String(fd.get("name") ?? "") }),
    description: String(fd.get("description") ?? ""),
    status: String(fd.get("status") ?? "DRAFT"),
    position: String(fd.get("position") ?? "0") || "0",
    coverImageId: String(fd.get("coverImageId") ?? ""),
    designIds: fd.getAll("designIds").map(String)
  });
}

type Acting = Awaited<ReturnType<typeof assertPermission>>;

async function save(k: Kind, fd: FormData, mode: "create" | "update", acting: Acting) {
  const id = String(fd.get("id") ?? "");
  const where = mode === "create" ? `${base(k)}/new` : `${base(k)}/${id}/edit`;

  const parsed = read(fd, k);
  if (!parsed.success) fail(k, where, parsed.error.issues[0]?.message ?? "Check the form and try again.");
  const d = parsed.data as z.infer<typeof shared> & { title?: string; name?: string; featured?: boolean };
  const label = (k === "collection" ? d.title : d.name)!;
  const table = k === "collection" ? collections : categories;
  const labelCol = k === "collection" ? collections.title : categories.name;

  // The name and the slug must each be free, apart from this row itself.
  const slug = slugify(label);
  if (!slug) fail(k, where, "That name has no letters or numbers to build an address from.");
  const clash = await db
    .select({ id: table.id })
    .from(table)
    .where(mode === "update" ? and(ne(table.id, id), eq(labelCol, label)) : eq(labelCol, label))
    .limit(1);
  const slugClash = await db
    .select({ id: table.id })
    .from(table)
    .where(mode === "update" ? and(ne(table.id, id), eq(table.slug, slug)) : eq(table.slug, slug))
    .limit(1);
  if (clash.length || (mode === "create" && slugClash.length)) {
    fail(k, where, `Another ${k} already uses that name.`);
  }

  if (d.coverImageId) {
    const [img] = await db.select({ id: designImages.id }).from(designImages).where(eq(designImages.id, d.coverImageId)).limit(1);
    if (!img) fail(k, where, "That cover photograph no longer exists. Choose another.");
  }

  let previous: { label: string; status: string } | null = null;
  let finalId = id;
  let finalSlug = slug;

  try {
    await db.transaction(async (tx) => {
      if (mode === "create") {
        const values =
          k === "collection"
            ? { slug, title: label, description: d.description, status: d.status, featured: Boolean(d.featured), position: d.position, coverImageId: d.coverImageId }
            : { slug, name: label, description: d.description, status: d.status, position: d.position, coverImageId: d.coverImageId };
        if (k === "collection") {
          const [created] = await tx.insert(collections).values(values as typeof collections.$inferInsert).returning({ id: collections.id });
          finalId = created!.id;
        } else {
          const [created] = await tx.insert(categories).values(values as typeof categories.$inferInsert).returning({ id: categories.id });
          finalId = created!.id;
        }
      } else {
        const [old] =
          k === "collection"
            ? await tx.select().from(collections).where(eq(collections.id, id))
            : await tx.select().from(categories).where(eq(categories.id, id));
        if (!old) throw new Error("MISSING");
        const oldLabel = "title" in old ? old.title : old.name;
        previous = { label: oldLabel, status: old.status };
        finalSlug = old.slug; // addresses stay stable so shared links keep working

        if (k === "collection") {
          await tx.update(collections).set({ title: label, description: d.description, status: d.status, featured: Boolean(d.featured), position: d.position, coverImageId: d.coverImageId }).where(eq(collections.id, id));
          if (oldLabel !== label) await tx.update(bracelets).set({ collection: label }).where(eq(bracelets.collection, oldLabel));
        } else {
          await tx.update(categories).set({ name: label, description: d.description, status: d.status, position: d.position, coverImageId: d.coverImageId }).where(eq(categories.id, id));
          if (oldLabel !== label) await tx.update(designs).set({ category: label }).where(eq(designs.category, oldLabel));
        }
      }

      // Membership: the checked designs are in, designs that were in and are not checked are out.
      const wanted = new Set(d.designIds);
      const current =
        k === "collection"
          ? new Set((await tx.selectDistinct({ id: bracelets.designId }).from(bracelets).where(eq(bracelets.collection, label))).map((r) => r.id))
          : new Set((await tx.select({ id: designs.id }).from(designs).where(eq(designs.category, label))).map((r) => r.id));
      for (const designId of wanted) {
        if (current.has(designId)) continue;
        if (k === "collection") await tx.update(bracelets).set({ collection: label }).where(eq(bracelets.designId, designId));
        else await tx.update(designs).set({ category: label }).where(eq(designs.id, designId));
      }
      for (const designId of current) {
        if (wanted.has(designId)) continue;
        if (k === "collection") await tx.update(bracelets).set({ collection: "" }).where(and(eq(bracelets.designId, designId), eq(bracelets.collection, label)));
        else await tx.update(designs).set({ category: "" }).where(and(eq(designs.id, designId), eq(designs.category, label)));
      }
    });
  } catch (err) {
    if (String(err).includes("MISSING")) fail(k, base(k), `That ${k} no longer exists.`);
    if (String(err).includes("UNIQUE")) fail(k, where, `Another ${k} already uses that name.`);
    throw err;
  }

  await recordChange({
    actor: auditActor(acting),
    resource: k,
    resourceId: finalId,
    action: mode,
    before: previous ?? undefined,
    after: { label, status: d.status, designs: d.designIds.length }
  });

  refresh(k, finalSlug);
  redirect(`${base(k)}/${finalId}/edit?saved=1`);
}

// Each exported action checks the permission itself, then hands the verified actor to the shared code.
export async function createCollectionAction(fd: FormData) { await save("collection", fd, "create", await assertPermission("collections.manage")); }
export async function updateCollectionAction(fd: FormData) { await save("collection", fd, "update", await assertPermission("collections.manage")); }
export async function createCategoryAction(fd: FormData) { await save("category", fd, "create", await assertPermission("categories.manage")); }
export async function updateCategoryAction(fd: FormData) { await save("category", fd, "update", await assertPermission("categories.manage")); }

async function setStatus(k: Kind, fd: FormData, acting: Acting) {
  const id = String(fd.get("id") ?? "");
  const status = z.enum(STATUSES).safeParse(String(fd.get("status") ?? ""));
  if (!status.success) fail(k, base(k), "Unknown status.");

  const row =
    k === "collection"
      ? (await db.select().from(collections).where(eq(collections.id, id)).limit(1))[0]
      : (await db.select().from(categories).where(eq(categories.id, id)).limit(1))[0];
  if (!row) fail(k, base(k), `That ${k} no longer exists.`);

  if (k === "collection") await db.update(collections).set({ status: status.data! }).where(eq(collections.id, id));
  else await db.update(categories).set({ status: status.data! }).where(eq(categories.id, id));

  await recordChange({ actor: auditActor(acting), resource: k, resourceId: id, action: "status", before: { status: row!.status }, after: { status: status.data } });
  refresh(k, row!.slug);
  redirect(`${base(k)}?saved=1`);
}

export async function setCollectionStatusAction(fd: FormData) { await setStatus("collection", fd, await assertPermission("collections.manage")); }
export async function setCategoryStatusAction(fd: FormData) { await setStatus("category", fd, await assertPermission("categories.manage")); }
