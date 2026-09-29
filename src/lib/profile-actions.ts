"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { profileSchema, passwordChangeSchema } from "@/lib/validation";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";

export async function updateProfileAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const parsed = profileSchema.safeParse({ name: String(formData.get("name") ?? "") });
  if (!parsed.success) {
    redirect(`/account/settings?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid name")}`);
  }

  await db.update(users).set({ name: parsed.data.name }).where(eq(users.id, user.id));
  revalidatePath("/", "layout");
  redirect("/account/settings?success=profile");
}

export async function changePasswordAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const parsed = passwordChangeSchema.safeParse({
    currentPassword: String(formData.get("currentPassword") ?? ""),
    newPassword: String(formData.get("newPassword") ?? "")
  });
  if (!parsed.success) {
    redirect(`/account/settings?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`);
  }

  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  const valid = row ? await verifyPassword(parsed.data.currentPassword, row.passwordHash) : false;
  if (!valid) {
    redirect(`/account/settings?error=${encodeURIComponent("Your current password is incorrect.")}`);
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.update(users).set({ passwordHash }).where(eq(users.id, user.id));
  redirect("/account/settings?success=password");
}
