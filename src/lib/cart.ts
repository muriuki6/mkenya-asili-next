import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, designs, artisanProfiles, communities, cartItems } from "@/db/schema";
import { readCartIds } from "@/lib/cart-cookie";
import { getCurrentUser } from "@/lib/auth";

/** Every bracelet is a unique physical/digital unit, so "quantity" is always 1 —
 * the cart is a set of bracelet ids, each purchasable once. Mutations
 * (add/remove/clear) live in cart-actions.ts as Server Actions. */
export async function getCartItems(options: { includeUnavailable?: boolean } = {}) {
  const ids = readCartIds();
  const user = await getCurrentUser();
  if (user) {
    const saved = await db.select({ braceletId: cartItems.braceletId }).from(cartItems)
      .where(eq(cartItems.userId, user.id)).orderBy(asc(cartItems.createdAt));
    for (const row of saved) if (!ids.includes(row.braceletId)) ids.push(row.braceletId);
  }
  if (ids.length === 0) return [];

  const rows = await db
    .select({
      id: bracelets.id,
      code: bracelets.code,
      priceUSD: bracelets.priceUSD,
      status: bracelets.status,
      editionNumber: bracelets.editionNumber,
      editionSize: bracelets.editionSize,
      // Carried so checkout can attribute a stock movement to the design the
      // piece belongs to, which is the level inventory is tracked at.
      designId: bracelets.designId,
      designName: designs.name,
      designColors: designs.colors,
      artisanName: artisanProfiles.name,
      communityName: communities.name
    })
    .from(bracelets)
    .where(inArray(bracelets.id, ids))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(bracelets.communityId, communities.id));

  // Preserve add-order and silently drop anything no longer in stock
  // (already bought by someone else, or removed by an admin).
  const byId = new Map(rows.map((r) => [r.id, r]));
  const items = ids
    .map((id) => byId.get(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r))
    .map((row) => ({ ...row, available: row.status === "IN_STOCK" }));
  return options.includeUnavailable ? items : items.filter((row) => row.available);
}

export async function getCartCount(): Promise<number> {
  const items = await getCartItems();
  return items.filter((item) => item.available).length;
}

export async function getCartTotalUSD(): Promise<number> {
  const items = await getCartItems();
  return items.filter((item) => item.available).reduce((sum, i) => sum + i.priceUSD, 0);
}
