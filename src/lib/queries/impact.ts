import "server-only";
import { sql, eq, desc } from "drizzle-orm";
import { db } from "@/db/client";
import {
  ledgerEntries,
  orderItems,
  bracelets,
  artisanProfiles,
  communities,
  impactInitiatives
} from "@/db/schema";

export async function getImpactSummary() {
  const buckets = await db
    .select({ bucket: ledgerEntries.bucket, total: sql<number>`sum(${ledgerEntries.amountUSD})` })
    .from(ledgerEntries)
    .groupBy(ledgerEntries.bucket);

  const totals = { ARTISAN: 0, PLATFORM: 0, COMMUNITY: 0 };
  for (const b of buckets) totals[b.bucket] = Number(b.total) || 0;

  const [{ artisansSupported }] = await db
    .select({ artisansSupported: sql<number>`count(distinct ${bracelets.artisanId})` })
    .from(bracelets)
    .where(sql`${bracelets.status} in ('SOLD','ACTIVATED')`);

  const [{ communitiesSupported }] = await db
    .select({ communitiesSupported: sql<number>`count(distinct ${bracelets.communityId})` })
    .from(bracelets)
    .where(sql`${bracelets.status} in ('SOLD','ACTIVATED')`);

  const [{ braceletsSold }] = await db
    .select({ braceletsSold: sql<number>`count(*)` })
    .from(bracelets)
    .where(sql`${bracelets.status} in ('SOLD','ACTIVATED')`);

  const [{ braceletsCreated }] = await db
    .select({ braceletsCreated: sql<number>`count(*)` })
    .from(bracelets);

  return {
    totals,
    grandTotal: totals.ARTISAN + totals.PLATFORM + totals.COMMUNITY,
    artisansSupported: Number(artisansSupported) || 0,
    communitiesSupported: Number(communitiesSupported) || 0,
    braceletsSold: Number(braceletsSold) || 0,
    braceletsCreated: Number(braceletsCreated) || 0
  };
}

export async function getInitiativesWithCommunity() {
  return db
    .select({
      id: impactInitiatives.id,
      title: impactInitiatives.title,
      description: impactInitiatives.description,
      partner: impactInitiatives.partner,
      status: impactInitiatives.status,
      targetDate: impactInitiatives.targetDate,
      amountUSD: impactInitiatives.amountUSD,
      communityName: communities.name,
      communitySlug: communities.slug
    })
    .from(impactInitiatives)
    .innerJoin(communities, eq(impactInitiatives.communityId, communities.id))
    .orderBy(impactInitiatives.targetDate);
}

export async function getArtisanEarnings() {
  const earnedUSD = sql<number>`coalesce(sum(${ledgerEntries.amountUSD}), 0)`;
  return db
    .select({
      artisanId: artisanProfiles.id,
      name: artisanProfiles.name,
      communityName: communities.name,
      earnedUSD
    })
    .from(artisanProfiles)
    .innerJoin(communities, eq(artisanProfiles.communityId, communities.id))
    .leftJoin(bracelets, eq(bracelets.artisanId, artisanProfiles.id))
    .leftJoin(orderItems, eq(orderItems.braceletId, bracelets.id))
    .leftJoin(
      ledgerEntries,
      sql`${ledgerEntries.orderItemId} = ${orderItems.id} and ${ledgerEntries.bucket} = 'ARTISAN'`
    )
    .groupBy(artisanProfiles.id)
    .orderBy(desc(earnedUSD));
}
