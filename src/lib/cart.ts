import { designLive } from "@/lib/catalogue";
import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, designs, artisanProfiles, communities } from "@/db/schema";
import { readCartIds } from "@/lib/cart-cookie";

/** Every bracelet is a unique physical/digital unit, so "quantity" is always 1 —
 * the cart is a set of bracelet ids, each purchasable once. Mutations
 * (add/remove/clear) live in cart-actions.ts as Server Actions. */
export async function getCartItems() {
  const ids = readCartIds();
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
    .where(and(inArray(bracelets.id, ids), designLive()))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(bracelets.communityId, communities.id));

  // Preserve add-order and silently drop anything no longer in stock
  // (already bought by someone else, or removed by an admin).
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids
    .map((id) => byId.get(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r) && r!.status === "IN_STOCK");
}

export async function getCartCount(): Promise<number> {
  const items = await getCartItems();
  return items.length;
}

export async function getCartTotalUSD(): Promise<number> {
  const items = await getCartItems();
  return items.reduce((sum, i) => sum + i.priceUSD, 0);
}
