"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { communities } from "@/db/schema";
import { communitySchema } from "@/lib/validation";
import { assertPermission } from "@/lib/admin/actor";

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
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
  await assertPermission("communities.manage");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/communities/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }

  await db.insert(communities).values({ ...parsed.data, slug: slugify(parsed.data.name) });
  revalidatePath("/admin/communities");
  revalidatePath("/communities");
  redirect("/admin/communities");
}

export async function updateCommunityAction(formData: FormData) {
  await assertPermission("communities.manage");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/communities/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }

  await db
    .update(communities)
    .set({ ...parsed.data, slug: slugify(parsed.data.name) })
    .where(eq(communities.id, id));
  revalidatePath("/admin/communities");
  revalidatePath("/communities");
  redirect("/admin/communities");
}

export async function deleteCommunityAction(formData: FormData) {
  await assertPermission("communities.manage");
  const id = String(formData.get("id") ?? "");
  try {
    await db.delete(communities).where(eq(communities.id, id));
  } catch {
    redirect(
      `/admin/communities?error=${encodeURIComponent(
        "Can't delete a community that still has artisans, designs or bracelets linked to it."
      )}`
    );
  }
  revalidatePath("/admin/communities");
  redirect("/admin/communities");
}
