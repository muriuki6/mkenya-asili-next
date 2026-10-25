import "server-only";
import { cache } from "react";
import { and, asc, eq, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  bracelets,
  designs,
  communities,
  journeyEvents,
  impactInitiatives,
  ledgerEntries,
  orderItems,
  storyContent
} from "@/db/schema";
import { designLive, isDesignLive } from "@/lib/catalogue";
import { getBraceletByCode, getJourney } from "@/lib/queries/bracelet";
import { getDesignImages, getPrimaryImagesBySlug } from "@/lib/queries/design-images";

import { CODE_PATTERN } from "@/lib/passport-status";
export { CODE_PATTERN };

/**
 * Everything the NFC passport shows about one piece, and nothing about its
 * buyer. `ownerId` is returned only so a signed-in owner can be recognised on
 * the server; it is never rendered or put in metadata.
 *
 * A piece whose design is not public (draft, archived, scheduled) is only
 * viewable once it has been sold, so a tag cannot expose an unreleased design.
 */
export const getPassportView = cache(async (rawCode: string) => {
  if (!CODE_PATTERN.test(rawCode)) return null;
  const bracelet = await getBraceletByCode(rawCode);
  if (!bracelet) return null;
  if (bracelet.status === "IN_STOCK" && !isDesignLive(bracelet.design)) return null;

  const [images, journey, impactRows, contentRows] = await Promise.all([
    getDesignImages(bracelet.design.id),
    getJourney(bracelet.id),
    db
      .select({ bucket: ledgerEntries.bucket, amountUSD: ledgerEntries.amountUSD })
      .from(ledgerEntries)
      .innerJoin(orderItems, eq(ledgerEntries.orderItemId, orderItems.id))
      .where(eq(orderItems.braceletId, bracelet.id)),
    db.select().from(storyContent).where(eq(storyContent.braceletId, bracelet.id)).limit(1)
  ]);
  let content = contentRows[0] ?? null;

  // The portrait belongs to the artisan, not to one piece: when this piece has
  // none of its own, borrow the one set on another piece by the same maker.
  if (!content?.artisanPhotoUrl) {
    const [sibling] = await db
      .select({ url: storyContent.artisanPhotoUrl })
      .from(storyContent)
      .innerJoin(bracelets, eq(storyContent.braceletId, bracelets.id))
      .where(and(eq(bracelets.artisanId, bracelet.artisan.id), isNotNull(storyContent.artisanPhotoUrl)))
      .limit(1);
    if (sibling?.url) content = { ...(content ?? { braceletId: bracelet.id }), artisanPhotoUrl: sibling.url } as typeof content;
  }

  const impact = { ARTISAN: 0, PLATFORM: 0, COMMUNITY: 0 };
  for (const r of impactRows) impact[r.bucket] += r.amountUSD;

  return { bracelet, images, journey, impact, hasLedger: impactRows.length > 0, content };
});

export type PassportView = NonNullable<Awaited<ReturnType<typeof getPassportView>>>;

/** Other pieces by the same maker that are on sale now, one card each. */
export async function getMoreFromArtisan(artisanId: string, excludeDesignId: string) {
  const rows = await db
    .select({
      code: bracelets.code,
      priceUSD: bracelets.priceUSD,
      name: designs.name,
      slug: designs.slug,
      designId: designs.id
    })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(
      and(
        eq(bracelets.artisanId, artisanId),
        eq(bracelets.status, "IN_STOCK"),
        ne(designs.id, excludeDesignId),
        designLive()
      )
    )
    .orderBy(asc(bracelets.priceUSD));
  const seen = new Set<string>();
  const unique = rows.filter((r) => (seen.has(r.designId) ? false : (seen.add(r.designId), true))).slice(0, 6);
  const imgs = await getPrimaryImagesBySlug(unique.map((r) => r.slug));
  return unique.map((r) => ({ ...r, imageId: imgs.get(r.slug)?.id ?? null }));
}

export async function getCommunityInitiatives(communityId: string) {
  return db
    .select({
      id: impactInitiatives.id,
      title: impactInitiatives.title,
      description: impactInitiatives.description,
      partner: impactInitiatives.partner,
      status: impactInitiatives.status,
      targetDate: impactInitiatives.targetDate
    })
    .from(impactInitiatives)
    .where(eq(impactInitiatives.communityId, communityId))
    .orderBy(asc(impactInitiatives.targetDate));
}

/**
 * Every community initiative on record, across all communities, soonest first.
 * Public by nature: the impact page lists where the community share goes.
 */
export async function getAllInitiatives() {
  return db
    .select({
      id: impactInitiatives.id,
      title: impactInitiatives.title,
      description: impactInitiatives.description,
      partner: impactInitiatives.partner,
      status: impactInitiatives.status,
      targetDate: impactInitiatives.targetDate,
      amountUSD: impactInitiatives.amountUSD,
      communityId: impactInitiatives.communityId,
      communityName: communities.name,
      county: communities.county
    })
    .from(impactInitiatives)
    .innerJoin(communities, eq(impactInitiatives.communityId, communities.id))
    .orderBy(asc(impactInitiatives.targetDate));
}

/**
 * Where pieces have travelled, aggregated by city. Counts only: no bracelet
 * code, no owner, no timestamps, so a row can never be traced to a person.
 */
export async function getJourneyLocations() {
  const rows = await db
    .select({
      city: journeyEvents.city,
      country: journeyEvents.country,
      lat: sql<number>`avg(${journeyEvents.lat})`,
      lon: sql<number>`avg(${journeyEvents.lon})`,
      pieces: sql<number>`count(distinct ${journeyEvents.braceletId})`
    })
    .from(journeyEvents)
    .groupBy(journeyEvents.city, journeyEvents.country)
    .orderBy(sql`count(distinct ${journeyEvents.braceletId}) desc`);
  return rows.map((r) => ({ ...r, lat: Number(r.lat), lon: Number(r.lon), pieces: Number(r.pieces) }));
}

export async function getAllCommunitiesLite() {
  return db
    .select({
      slug: communities.slug,
      name: communities.name,
      county: communities.county,
      status: communities.status,
      summary: communities.summary
    })
    .from(communities)
    .orderBy(asc(communities.name));
}

/** How many different pieces have a recorded journey, counted once each. A number only. */
export async function getJourneyPieceCount() {
  const [row] = await db.select({ n: sql<number>`count(distinct ${journeyEvents.braceletId})` }).from(journeyEvents);
  return Number(row?.n) || 0;
}
