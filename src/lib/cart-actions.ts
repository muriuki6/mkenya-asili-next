"use server";

import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, cartItems } from "@/db/schema";
import { readCartIds, writeCartIds } from "@/lib/cart-cookie";
import { getCurrentUser } from "@/lib/auth";

/** Add cookie contents to the account cart after a successful sign-in. One-off
 * bracelet IDs are unique, and stock is rechecked before they are retained. */
export async function mergeGuestCart(userId: string) {
  const guestIds = readCartIds();
  if (guestIds.length) {
    const inStock = await db.select({ id: bracelets.id }).from(bracelets)
      .where(and(eq(bracelets.status, "IN_STOCK"), inArray(bracelets.id, guestIds)));
    const available = new Set(inStock.map((row) => row.id));
    const existing = await db.select({ braceletId: cartItems.braceletId }).from(cartItems)
      .where(eq(cartItems.userId, userId));
    const already = new Set(existing.map((row) => row.braceletId));
    for (const braceletId of guestIds) {
      if (available.has(braceletId) && !already.has(braceletId)) {
        await db.insert(cartItems).values({ userId, braceletId }).onConflictDoNothing();
      }
    }
  }
  writeCartIds([]);
}

export async function addToCart(braceletId: string) {
  const [row] = await db
    .select({ id: bracelets.id, status: bracelets.status })
    .from(bracelets)
    .where(eq(bracelets.id, braceletId))
    .limit(1);
  if (!row || row.status !== "IN_STOCK") {
    return { ok: false, error: "That bracelet is no longer available." };
  }

  const ids = readCartIds();
  // A bracelet is a unique one-off unit: it can appear at most once.
  if (!ids.includes(braceletId)) ids.push(braceletId);
  writeCartIds(ids);
  const user = await getCurrentUser();
  if (user) await db.insert(cartItems).values({ userId: user.id, braceletId }).onConflictDoNothing();
  return { ok: true };
}

export async function removeFromCart(braceletId: string) {
  const ids = readCartIds().filter((id) => id !== braceletId);
  writeCartIds(ids);
  const user = await getCurrentUser();
  if (user) await db.delete(cartItems).where(and(eq(cartItems.userId, user.id), eq(cartItems.braceletId, braceletId)));
  return { ok: true };
}

export async function clearCartCookie() {
  writeCartIds([]);
  const user = await getCurrentUser();
  if (user) await db.delete(cartItems).where(eq(cartItems.userId, user.id));
}
