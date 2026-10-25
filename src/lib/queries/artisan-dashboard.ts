import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { artisanProfiles, bracelets, designs, orderItems, ledgerEntries, communities } from "@/db/schema";

export async function getArtisanProfileForUser(userId: string) {
  const [row] = await db
    .select({
      profile: artisanProfiles,
      communityName: communities.name
    })
    .from(artisanProfiles)
    .innerJoin(communities, eq(artisanProfiles.communityId, communities.id))
    .where(eq(artisanProfiles.userId, userId))
    .limit(1);
  return row ?? null;
}

export async function getArtisanBracelets(artisanId: string) {
  return db
    .select({
      code: bracelets.code,
      status: bracelets.status,
      priceUSD: bracelets.priceUSD,
      editionNumber: bracelets.editionNumber,
      editionSize: bracelets.editionSize,
      designId: designs.id,
      designName: designs.name,
      designColors: designs.colors,
      createdAt: bracelets.createdAt
    })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(eq(bracelets.artisanId, artisanId))
    .orderBy(bracelets.createdAt);
}

export async function getArtisanEarningsTotal(artisanId: string) {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${ledgerEntries.amountUSD}), 0)` })
    .from(bracelets)
    .innerJoin(orderItems, eq(orderItems.braceletId, bracelets.id))
    .innerJoin(
      ledgerEntries,
      sql`${ledgerEntries.orderItemId} = ${orderItems.id} and ${ledgerEntries.bucket} = 'ARTISAN'`
    )
    .where(eq(bracelets.artisanId, artisanId));
  return Number(row?.total) || 0;
}
