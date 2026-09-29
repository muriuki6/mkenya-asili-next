"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { artisanProfiles } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { z } from "zod";

const schema = z.object({
  bio: z.string().trim().min(10).max(2000),
  craftHistory: z.string().trim().min(10).max(2000),
  quote: z.string().trim().min(5).max(600)
});

export async function updateArtisanProfileAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const parsed = schema.safeParse({
    bio: String(formData.get("bio") ?? ""),
    craftHistory: String(formData.get("craftHistory") ?? ""),
    quote: String(formData.get("quote") ?? "")
  });
  if (!parsed.success) {
    redirect(
      `/artisan/dashboard?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Check the form.")}`
    );
  }

  const [profile] = await db
    .select({ id: artisanProfiles.id })
    .from(artisanProfiles)
    .where(eq(artisanProfiles.userId, user.id))
    .limit(1);
  if (!profile) redirect("/artisan/dashboard");

  await db.update(artisanProfiles).set(parsed.data).where(eq(artisanProfiles.id, profile.id));
  revalidatePath("/artisan/dashboard");
  redirect("/artisan/dashboard?success=1");
}
