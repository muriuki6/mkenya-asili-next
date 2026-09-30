"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { artisanProfiles } from "@/db/schema";
import { artisanSchema } from "@/lib/validation";
import { assertPermission } from "@/lib/admin/actor";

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
  await assertPermission("artisans.manage");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/artisans/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  await db.insert(artisanProfiles).values(parsed.data);
  revalidatePath("/admin/artisans");
  redirect("/admin/artisans");
}

export async function updateArtisanAction(formData: FormData) {
  await assertPermission("artisans.manage");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/artisans/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }
  await db.update(artisanProfiles).set(parsed.data).where(eq(artisanProfiles.id, id));
  revalidatePath("/admin/artisans");
  redirect("/admin/artisans");
}

export async function deleteArtisanAction(formData: FormData) {
  await assertPermission("artisans.manage");
  const id = String(formData.get("id") ?? "");
  try {
    await db.delete(artisanProfiles).where(eq(artisanProfiles.id, id));
  } catch {
    redirect(
      `/admin/artisans?error=${encodeURIComponent("Can't delete an artisan that still has designs or bracelets linked to them.")}`
    );
  }
  revalidatePath("/admin/artisans");
  redirect("/admin/artisans");
}
