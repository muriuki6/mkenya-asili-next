import { designLive } from "@/lib/catalogue";
import "server-only";
import { eq, or, like, and } from "drizzle-orm";
import { db } from "@/db/client";
import { designs, artisanProfiles, communities, contentEntries, bracelets } from "@/db/schema";

export async function globalSearch(query: string, limit = 12) {
  const q = query.trim();
  if (!q) return { products: [], artisans: [], communities: [], stories: [], collections: [] };

  const term = `%${q}%`;

  const products = await db
    .select({
      id: designs.id,
      name: designs.name,
      slug: designs.slug,
      artisanName: artisanProfiles.name,
      communityName: communities.name
    })
    .from(designs)
    .innerJoin(artisanProfiles, eq(designs.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(designs.communityId, communities.id))
    .where(and(designLive(), or(like(designs.name, term), like(designs.story, term))))
    .limit(limit);

  const artisans = await db
    .select({
      id: artisanProfiles.id,
      name: artisanProfiles.name
    })
    .from(artisanProfiles)
    .where(or(like(artisanProfiles.name, term), like(artisanProfiles.bio, term)))
    .limit(limit);

  const communitiesRes = await db
    .select({
      id: communities.id,
      name: communities.name,
      slug: communities.slug
    })
    .from(communities)
    .where(or(like(communities.name, term), like(communities.summary, term)))
    .limit(limit);

  const stories = await db
    .select({
      id: contentEntries.id,
      title: contentEntries.title,
      slug: contentEntries.slug
    })
    .from(contentEntries)
    .where(and(eq(contentEntries.status, "PUBLISHED"), like(contentEntries.title, term)))
    .limit(limit);

  const collections = await db
    .selectDistinct({ collection: bracelets.collection })
    .from(bracelets)
    .where(like(bracelets.collection, term))
    .limit(limit);

  return { products, artisans, communities: communitiesRes, stories, collections };
}
