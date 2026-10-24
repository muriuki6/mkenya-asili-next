"use server";

import { and, eq } from "drizzle-orm";
import { designLive } from "@/lib/catalogue";
import { db } from "@/db/client";
import { bracelets, designs } from "@/db/schema";
import { readCartIds, writeCartIds } from "@/lib/cart-cookie";

export async function addToCart(braceletId: string) {
  const [row] = await db
    .select({ id: bracelets.id, status: bracelets.status })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(and(eq(bracelets.id, braceletId), designLive()))
    .limit(1);
  if (!row || row.status !== "IN_STOCK") {
    return { ok: false, error: "That bracelet is no longer available." };
  }

  const ids = readCartIds();
  // A bracelet is a unique one-off unit: it can appear at most once.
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
