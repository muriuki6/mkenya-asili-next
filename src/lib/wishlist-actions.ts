"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { wishlists, bracelets } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { addToCart } from "@/lib/cart-actions";
import { safeNext } from "@/lib/safe-redirect";

const addSchema = z.object({
  designId: z.string().min(1)
});

const removeSchema = z.object({
  wishlistItemId: z.string().min(1)
});

export async function addToWishlistAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    // Bring them back to the piece they were looking at once they have signed in.
    const back = safeNext(String(formData.get("returnTo") ?? ""), "/shop");
    redirect(`/login?next=${encodeURIComponent(back)}`);
  }

  const parsed = addSchema.safeParse({
    designId: String(formData.get("designId") ?? "")
  });
  if (!parsed.success) redirect("/shop");

  // Check if already in wishlist
  const [existing] = await db
    .select({ id: wishlists.id })
    .from(wishlists)
    .where(and(eq(wishlists.userId, user.id), eq(wishlists.designId, parsed.data.designId)))
    .limit(1);

  if (!existing) {
    await db.insert(wishlists).values({
      userId: user.id,
      designId: parsed.data.designId
    });
  }

  revalidatePath("/shop");
  revalidatePath(`/shop/${parsed.data.designId}`);
  redirect("/account/wishlist");
}

export async function removeFromWishlistAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const parsed = removeSchema.safeParse({
    wishlistItemId: String(formData.get("wishlistItemId") ?? "")
  });
  if (!parsed.success) redirect("/account/wishlist");

  await db
    .delete(wishlists)
    .where(and(eq(wishlists.id, parsed.data.wishlistItemId), eq(wishlists.userId, user.id)));

  revalidatePath("/account/wishlist");
  redirect("/account/wishlist");
}

export async function addToCartFromWishlistAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const parsed = addSchema.safeParse({
    designId: String(formData.get("designId") ?? "")
  });
  if (!parsed.success) redirect("/account/wishlist");

  // Get available bracelet
  const [bracelet] = await db
    .select({ id: bracelets.id })
    .from(bracelets)
    .where(and(eq(bracelets.designId, parsed.data.designId), eq(bracelets.status, "IN_STOCK")))
    .limit(1);

  if (!bracelet) {
    redirect("/account/wishlist?error=Item+unavailable");
  }

  await addToCart(bracelet.id);

  revalidatePath("/cart");
  redirect("/cart");
}
