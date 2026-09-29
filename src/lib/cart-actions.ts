"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets } from "@/db/schema";
import { readCartIds, writeCartIds } from "@/lib/cart-cookie";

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
  if (!ids.includes(braceletId)) ids.push(braceletId);
  writeCartIds(ids);
  return { ok: true };
}

export async function removeFromCart(braceletId: string) {
  const ids = readCartIds().filter((id) => id !== braceletId);
  writeCartIds(ids);
  return { ok: true };
}

export async function clearCartCookie() {
  writeCartIds([]);
}
