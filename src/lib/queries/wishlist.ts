import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { wishlists, designs, artisanProfiles, communities, bracelets } from "@/db/schema";

export async function getUserWishlist(userId: string) {
  const rows = await db
    .select({
      id: wishlists.id,
      designId: designs.id,
      designSlug: designs.slug,
      designName: designs.name,
      designColors: designs.colors,
      artisanName: artisanProfiles.name,
      communityName: communities.name,
      priceUSD: bracelets.priceUSD
    })
    .from(wishlists)
    .innerJoin(designs, eq(wishlists.designId, designs.id))
    .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(designs.communityId, communities.id))
    .leftJoin(bracelets, eq(designs.id, bracelets.designId))
    .where(eq(wishlists.userId, userId))
    .groupBy(wishlists.id)
    .orderBy(desc(wishlists.createdAt));

  const withStock = await Promise.all(
    rows.map(async (row) => {
      const inStock = await db
        .select({ count: bracelets.id })
        .from(bracelets)
        .where(and(eq(bracelets.designId, row.designId), eq(bracelets.status, "IN_STOCK")));
      return {
        ...row,
        isInStock: inStock.length > 0 || (await checkStock(row.designId))
      };
    })
  );

  return withStock;
}

async function checkStock(designId: string) {
  const [result] = await db
    .select({ count: bracelets.id })
    .from(bracelets)
    .where(and(eq(bracelets.designId, designId), eq(bracelets.status, "IN_STOCK")))
    .limit(1);
  return Boolean(result);
}

/** Whether this person has already saved the design (so the product page can say so). */
export async function isDesignInWishlist(userId: string, designId: string) {
  const [row] = await db
    .select({ id: wishlists.id })
    .from(wishlists)
    .where(and(eq(wishlists.userId, userId), eq(wishlists.designId, designId)))
    .limit(1);
  return Boolean(row);
}
