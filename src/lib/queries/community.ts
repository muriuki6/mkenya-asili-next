import { designLive } from "@/lib/catalogue";
import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { communities, artisanProfiles, designs, bracelets, impactInitiatives, communityMembers } from "@/db/schema";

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
    .where(and(eq(designs.communityId, community.id), designLive()));

  const [{ inStock }] = await db
    .select({ inStock: sql<number>`count(*)` })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(and(eq(bracelets.communityId, community.id), eq(bracelets.status, "IN_STOCK"), designLive()));

  const initiatives = await db
    .select()
    .from(impactInitiatives)
    .where(eq(impactInitiatives.communityId, community.id));

  /**
   * The people, filtered to those who have agreed to be named.
   *
   * The only member read on the public side, and the `consent_given` condition is
   * part of this query rather than something the page checks: a page that
   * decided for itself whether somebody was publishable would be one careless
   * edit away from publishing somebody who had not agreed to it, and the person
   * would have no way of knowing. Filtering here means there is no version of
   * this query that returns an unconsented name.
   *
   * Deliberately no email, no joined date and no internal note field — only what
   * somebody agreed to be named with.
   */
  const members = await db
    .select({
      name: communityMembers.name,
      role: communityMembers.role,
      bio: communityMembers.bio
    })
    .from(communityMembers)
    .where(
      and(
        eq(communityMembers.communityId, community.id),
        eq(communityMembers.consentGiven, true)
      )
    )
    .orderBy(communityMembers.name);

  return {
    community,
    artisans,
    designs: communityDesigns,
    inStockCount: Number(inStock),
    initiatives,
    members
  };
}

/** How many named makers each community has, keyed by community id. Counts only; no personal detail. */
export async function getCommunityMakerCounts(): Promise<Map<string, number>> {
  const rows = await db
    .select({ communityId: artisanProfiles.communityId, n: sql<number>`count(*)` })
    .from(artisanProfiles)
    .groupBy(artisanProfiles.communityId);
  return new Map(rows.map((r) => [r.communityId, Number(r.n)]));
}
