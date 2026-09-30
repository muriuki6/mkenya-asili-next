"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { designs } from "@/db/schema";
import { designSchema } from "@/lib/validation";
import { assertPermission } from "@/lib/admin/actor";

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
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

export async function createDesignAction(formData: FormData) {
  await assertPermission("products.create");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(`/admin/designs/new?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }
  await db.insert(designs).values({ ...parsed.data, slug: slugify(parsed.data.name) });
  revalidatePath("/admin/designs");
  redirect("/admin/designs");
}

export async function updateDesignAction(formData: FormData) {
  await assertPermission("products.update");
  const id = String(formData.get("id") ?? "");
  const parsed = parse(formData);
  if (!parsed.success) {
    redirect(
      `/admin/designs/${id}/edit?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }
  await db
    .update(designs)
    .set({ ...parsed.data, slug: slugify(parsed.data.name) })
    .where(eq(designs.id, id));
  revalidatePath("/admin/designs");
  redirect("/admin/designs");
}

export async function deleteDesignAction(formData: FormData) {
  await assertPermission("products.delete");
  const id = String(formData.get("id") ?? "");
  try {
    await db.delete(designs).where(eq(designs.id, id));
  } catch {
    redirect(`/admin/designs?error=${encodeURIComponent("Can't delete a design that still has bracelets linked to it.")}`);
  }
  revalidatePath("/admin/designs");
  redirect("/admin/designs");
}
