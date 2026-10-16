"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { communities } from "@/db/schema";
import { communitySchema } from "@/lib/validation";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { renameSlug, slugify } from "@/lib/slug";
import { isSlugTaken } from "@/lib/queries/admin";

/**
 * Communities — the places and networks behind the work.
 *
 * A community record carries a public claim about a county and a set of people,
 * so every change to one is audited. Status in particular is a decision with
 * consequences beyond the console: `FUTURE` communities are shown differently
 * on the public site, so flipping it is a publication.
 *
 * The web address is set on creation and held through an edit. A community's
 * address is the one public link to a place, and it is the sort of thing that
 * ends up on a printed card; renaming the community must not break it.
 */

function snapshot(c: typeof communities.$inferSelect) {
  return { name: c.name, slug: c.slug, county: c.county, status: c.status };
}

function parse(formData: FormData) {
  return communitySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    county: String(formData.get("county") ?? ""),
    status: String(formData.get("status") ?? ""),
    summary: String(formData.get("summary") ?? ""),
    description: String(formData.get("description") ?? ""),
    lat: String(formData.get("lat") ?? ""),
    lon: String(formData.get("lon") ?? "")
  });
}

export async function createCommunityAction(formData: FormData) {
  const acting = await assertPermission("communities.manage");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/communities/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }

  const slug = slugify(parsed.data.name);
  if (await isSlugTaken("communities", slug)) {
    redirect(
      `/admin/communities/new?error=${encodeURIComponent(
        `Another community already answers to ${slug}. Give this one a distinguishing name.`
      )}`
    );
  }

  const [created] = await db
    .insert(communities)
    .values({ ...parsed.data, slug })
    .returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "community",
    resourceId: created.id,
    action: "create",
    after: snapshot(created)
  });

  revalidatePath("/admin/communities");
  revalidatePath("/communities");
  redirect("/admin/communities");
}

export async function updateCommunityAction(formData: FormData) {
  const acting = await assertPermission("communities.manage");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/communities/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }
  const [before] = await db
    .select()
    .from(communities)
    .where(eq(communities.id, id))
    .limit(1);
  if (!before) redirect("/admin/communities?error=That+community+no+longer+exists.");

  const [after] = await db
    .update(communities)
    .set({ ...parsed.data, slug: renameSlug(before.slug, parsed.data.name) })
    .where(eq(communities.id, id))
    .returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "community",
    resourceId: id,
    action: "update",
    before: snapshot(before),
    after: snapshot(after)
  });

  revalidatePath("/admin/communities");
  revalidatePath("/communities");
  redirect("/admin/communities");
}

export async function deleteCommunityAction(formData: FormData) {
  const acting = await assertPermission("communities.manage");
  const id = String(formData.get("id") ?? "");
  const [before] = await db
    .select()
    .from(communities)
    .where(eq(communities.id, id))
    .limit(1);
  if (!before) redirect("/admin/communities?error=That+community+no+longer+exists.");

  try {
    await db.delete(communities).where(eq(communities.id, id));
  } catch {
    redirect(
      `/admin/communities?error=${encodeURIComponent(
        "Can't delete a community that still has artisans, designs or bracelets linked to it."
      )}`
    );
  }

  await recordChange({
    actor: auditActor(acting),
    resource: "community",
    resourceId: id,
    action: "delete",
    before: snapshot(before)
  });

  revalidatePath("/admin/communities");
  redirect("/admin/communities");
}
