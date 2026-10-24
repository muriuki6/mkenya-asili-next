"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { designRelated, designs } from "@/db/schema";
import { can } from "@/lib/admin/permissions";
import { designSchema } from "@/lib/validation";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { renameSlug, slugify } from "@/lib/slug";
import { isSlugTaken } from "@/lib/queries/admin";

/**
 * Designs — the documented colourways a piece is cut from.
 *
 * Audited here rather than in a domain layer, for the reason the artisan
 * actions give: these are direct database writes, and the entry is written by
 * the same code that performed the write. A design's name, community and maker
 * are the provenance claims the shop makes to a customer, so a later reader
 * needs to be able to see who changed them and what they said before.
 *
 * The web address is fixed at creation and left alone by an edit: correcting a
 * comma in a name must not move a URL that is already out in the world. The
 * unique index on `designs.slug` is the last line of defence, and a collision is
 * refused with a message rather than surfacing as a database error.
 */

/** The provenance-relevant fields. The narrative text is left out — it is long,
 *  and the point of the entry is who changed the claim, not a copy of it. */
function snapshot(d: typeof designs.$inferSelect) {
  return {
    name: d.name,
    slug: d.slug,
    category: d.category,
    colors: d.colors,
    status: d.status,
    publishAt: d.publishAt,
    communityId: d.communityId,
    artisanId: d.artisanId
  };
}

function parse(formData: FormData) {
  return designSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    communityId: String(formData.get("communityId") ?? ""),
    artisanId: String(formData.get("artisanId") ?? ""),
    story: String(formData.get("story") ?? ""),
    designInspiration: String(formData.get("designInspiration") ?? ""),
    dailyLifeContext: String(formData.get("dailyLifeContext") ?? ""),
    symbolicPatterns: String(formData.get("symbolicPatterns") ?? ""),
    livingTradition: String(formData.get("livingTradition") ?? ""),
    colors: String(formData.get("colors") ?? ""),
    category: String(formData.get("category") ?? "Bracelets")
  });
}

const STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

/** Publication and SEO fields. Publication needs products.publish; without it, existing values are kept. */
function extras(formData: FormData, canPublish: boolean) {
  const text = (k: string, max: number) => String(formData.get(k) ?? "").trim().slice(0, max) || null;
  const at = String(formData.get("publishAt") ?? "").trim();
  const status = String(formData.get("status") ?? "");
  const out: Record<string, unknown> = {
    seoTitle: text("seoTitle", 70),
    metaDescription: text("metaDescription", 200),
    tags: text("tags", 200),
    displayOrder: Math.max(0, Math.min(9999, Math.trunc(Number(formData.get("displayOrder")) || 0)))
  };
  if (canPublish) {
    if ((STATUSES as readonly string[]).includes(status)) out.status = status;
    // The picker is in Nairobi time (UTC+3).
    out.publishAt = at ? new Date(`${at}:00+03:00`) : null;
    if (out.publishAt && Number.isNaN((out.publishAt as Date).getTime())) out.publishAt = null;
  }
  return out;
}

async function saveRelated(designId: string, formData: FormData) {
  const ids = Array.from(new Set(formData.getAll("relatedIds").map(String))).filter((i) => i && i !== designId).slice(0, 12);
  await db.delete(designRelated).where(eq(designRelated.designId, designId));
  if (ids.length) await db.insert(designRelated).values(ids.map((relatedDesignId, position) => ({ designId, relatedDesignId, position })));
}

export async function createDesignAction(formData: FormData) {
  const acting = await assertPermission("products.create");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/designs/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  const slug = slugify(parsed.data.name);
  if (await isSlugTaken("designs", slug)) {
    redirect(
      `/admin/designs/new?error=${encodeURIComponent(
        `Another design already answers to ${slug}. Give this one a distinguishing name.`
      )}`
    );
  }

  const canPublish = can(acting.roles, "products.publish");
  // Without publish permission a new design starts as a draft, so nothing goes live unreviewed.
  const [created] = await db
    .insert(designs)
    .values({ ...parsed.data, slug, ...(canPublish ? {} : { status: "DRAFT" as const }), ...extras(formData, canPublish) })
    .returning();
  await saveRelated(created.id, formData);

  await recordChange({
    actor: auditActor(acting),
    resource: "design",
    resourceId: created.id,
    action: "create",
    after: snapshot(created)
  });

  revalidatePath("/admin/designs");
  // Straight to the photographs: a design with none is shown as its drawn colourway.
  redirect(`/admin/designs/${created.id}/edit?created=1#photographs`);
}

export async function updateDesignAction(formData: FormData) {
  const acting = await assertPermission("products.update");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/designs/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }
  const [before] = await db.select().from(designs).where(eq(designs.id, id)).limit(1);
  if (!before) redirect("/admin/designs?error=That+design+no+longer+exists.");

  const [after] = await db
    .update(designs)
    .set({ ...parsed.data, slug: renameSlug(before.slug, parsed.data.name), ...extras(formData, can(acting.roles, "products.publish")) })
    .where(eq(designs.id, id))
    .returning();
  await saveRelated(id, formData);

  await recordChange({
    actor: auditActor(acting),
    resource: "design",
    resourceId: id,
    action: "update",
    before: snapshot(before),
    after: snapshot(after)
  });

  revalidatePath("/admin/designs");
  redirect("/admin/designs");
}

export async function deleteDesignAction(formData: FormData) {
  const acting = await assertPermission("products.delete");
  const id = String(formData.get("id") ?? "");
  const [before] = await db.select().from(designs).where(eq(designs.id, id)).limit(1);
  if (!before) redirect("/admin/designs?error=That+design+no+longer+exists.");

  try {
    await db.delete(designs).where(eq(designs.id, id));
  } catch {
    redirect(`/admin/designs?error=${encodeURIComponent("Can't delete a design that still has bracelets linked to it.")}`);
  }

  await recordChange({
    actor: auditActor(acting),
    resource: "design",
    resourceId: id,
    action: "delete",
    before: snapshot(before)
  });

  revalidatePath("/admin/designs");
  redirect("/admin/designs");
}
