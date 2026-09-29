import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { communities, artisanProfiles, designs, bracelets, impactInitiatives } from "@/db/schema";

export async function getAllCommunities() {
  return db.select().from(communities).orderBy(communities.status, communities.name);
}

export async function getCommunityBySlug(slug: string) {
  const [community] = await db.select().from(communities).where(eq(communities.slug, slug)).limit(1);
  if (!community) return null;

  const artisans = await db
    .select()
    .from(artisanProfiles)
    .where(eq(artisanProfiles.communityId, community.id));

  const communityDesigns = await db
    .select()
    .from(designs)
    .where(eq(designs.communityId, community.id));

  const [{ inStock }] = await db
    .select({ inStock: sql<number>`count(*)` })
    .from(bracelets)
    .where(sql`${bracelets.communityId} = ${community.id} and ${bracelets.status} = 'IN_STOCK'`);

  const initiatives = await db
    .select()
    .from(impactInitiatives)
    .where(eq(impactInitiatives.communityId, community.id));

  return { community, artisans, designs: communityDesigns, inStockCount: Number(inStock), initiatives };
}
