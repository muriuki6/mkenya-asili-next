"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { artisanProfiles } from "@/db/schema";
import { artisanSchema } from "@/lib/validation";
import { assertPermission, auditActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";

/**
 * Maker profiles.
 *
 * These talk to the database directly rather than through a domain layer, so
 * the audit entry is written here — immediately after the write it describes,
 * by the same code that performed it. Every create, edit and removal of a
 * documented maker is a public claim about a person, which is exactly the kind
 * of thing the trail exists to be able to answer later.
 */

/** What is worth keeping of a profile: enough to identify it, no biography dump. */
function snapshot(a: typeof artisanProfiles.$inferSelect) {
  return {
    name: a.name,
    origin: a.origin,
    specialization: a.specialization,
    communityId: a.communityId,
    yearsActive: a.yearsActive,
    piecesMade: a.piecesMade
  };
}

function parse(formData: FormData) {
  return artisanSchema.safeParse({
    communityId: String(formData.get("communityId") ?? ""),
    name: String(formData.get("name") ?? ""),
    origin: String(formData.get("origin") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    craftHistory: String(formData.get("craftHistory") ?? ""),
    specialization: String(formData.get("specialization") ?? ""),
    yearsActive: String(formData.get("yearsActive") ?? ""),
    piecesMade: String(formData.get("piecesMade") ?? ""),
    countriesReached: String(formData.get("countriesReached") ?? ""),
    quote: String(formData.get("quote") ?? "")
  });
}

export async function createArtisanAction(formData: FormData) {
  const acting = await assertPermission("artisans.manage");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/artisans/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  const [created] = await db.insert(artisanProfiles).values(parsed.data).returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "artisan",
    resourceId: created.id,
    action: "create",
    after: snapshot(created)
  });

  revalidatePath("/admin/artisans");
  redirect("/admin/artisans");
}

export async function updateArtisanAction(formData: FormData) {
  const acting = await assertPermission("artisans.manage");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/artisans/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }
  // Read the row as it stands before overwriting it, so the trail records the
  // change rather than only the destination.
  const [before] = await db
    .select()
    .from(artisanProfiles)
    .where(eq(artisanProfiles.id, id))
    .limit(1);
  if (!before) redirect("/admin/artisans?error=That+artisan+no+longer+exists.");

  const [after] = await db
    .update(artisanProfiles)
    .set(parsed.data)
    .where(eq(artisanProfiles.id, id))
    .returning();

  await recordChange({
    actor: auditActor(acting),
    resource: "artisan",
    resourceId: id,
    action: "update",
    before: snapshot(before),
    after: snapshot(after)
  });

  revalidatePath("/admin/artisans");
  redirect("/admin/artisans");
}

export async function deleteArtisanAction(formData: FormData) {
  const acting = await assertPermission("artisans.manage");
  const id = String(formData.get("id") ?? "");
  const [before] = await db
    .select()
    .from(artisanProfiles)
    .where(eq(artisanProfiles.id, id))
    .limit(1);
  if (!before) redirect("/admin/artisans?error=That+artisan+no+longer+exists.");

  try {
    await db.delete(artisanProfiles).where(eq(artisanProfiles.id, id));
  } catch {
    redirect(
      `/admin/artisans?error=${encodeURIComponent("Can't delete an artisan that still has designs or bracelets linked to them.")}`
    );
  }

  await recordChange({
    actor: auditActor(acting),
    resource: "artisan",
    resourceId: id,
    action: "delete",
    before: snapshot(before)
  });

  revalidatePath("/admin/artisans");
  redirect("/admin/artisans");
}
