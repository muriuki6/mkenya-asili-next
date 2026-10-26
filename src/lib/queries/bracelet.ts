import "server-only";
import { cache } from "react";
import { eq, asc } from "drizzle-orm";
import { db } from "@/db/client";
import {
  bracelets,
  designs,
  artisanProfiles,
  communities,
  storyUnlocks,
  journeyEvents,
  orderItems,
  ledgerEntries,
  orders,
  users
} from "@/db/schema";

export const getBraceletByCode = cache(async (code: string) => {
  const [row] = await db
    .select({
      id: bracelets.id,
      code: bracelets.code,
      status: bracelets.status,
      collection: bracelets.collection,
      editionNumber: bracelets.editionNumber,
      editionSize: bracelets.editionSize,
      priceUSD: bracelets.priceUSD,
      size: bracelets.size,
      material: bracelets.material,
      dimensions: bracelets.dimensions,
      weightGrams: bracelets.weightGrams,
      createdAt: bracelets.createdAt,
      activatedAt: bracelets.activatedAt,
      ownerId: bracelets.ownerId,
      design: {
        id: designs.id,
        name: designs.name,
        slug: designs.slug,
        story: designs.story,
        designInspiration: designs.designInspiration,
        dailyLifeContext: designs.dailyLifeContext,
        symbolicPatterns: designs.symbolicPatterns,
        livingTradition: designs.livingTradition,
        colors: designs.colors,
        category: designs.category
      },
      artisan: {
        id: artisanProfiles.id,
        name: artisanProfiles.name,
        origin: artisanProfiles.origin,
        bio: artisanProfiles.bio,
        craftHistory: artisanProfiles.craftHistory,
        specialization: artisanProfiles.specialization,
        yearsActive: artisanProfiles.yearsActive,
        piecesMade: artisanProfiles.piecesMade,
        countriesReached: artisanProfiles.countriesReached,
        quote: artisanProfiles.quote,
        swatchSeed: artisanProfiles.swatchSeed
      },
      community: {
        id: communities.id,
        name: communities.name,
        slug: communities.slug,
        county: communities.county,
        status: communities.status
      }
    })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(bracelets.communityId, communities.id))
    .where(eq(bracelets.code, code.toUpperCase()))
    .limit(1);

  return row ?? null;
});

export async function getBraceletOwner(ownerId: string | null) {
  if (!ownerId) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.id, ownerId))
    .limit(1);
  return row ?? null;
}

export async function getStoryUnlocks(braceletId: string) {
  const rows = await db
    .select({ storyKey: storyUnlocks.storyKey })
    .from(storyUnlocks)
    .where(eq(storyUnlocks.braceletId, braceletId));
  return new Set(rows.map((r) => r.storyKey));
}

export async function getJourney(braceletId: string) {
  return db
    .select()
    .from(journeyEvents)
    .where(eq(journeyEvents.braceletId, braceletId))
    .orderBy(asc(journeyEvents.occurredAt));
}

export async function getBraceletImpact(braceletId: string) {
  const rows = await db
    .select({
      bucket: ledgerEntries.bucket,
      amountUSD: ledgerEntries.amountUSD,
      createdAt: ledgerEntries.createdAt
    })
    .from(ledgerEntries)
    .innerJoin(orderItems, eq(ledgerEntries.orderItemId, orderItems.id))
    .where(eq(orderItems.braceletId, braceletId));
  return rows;
}

export async function getOrderForBracelet(braceletId: string) {
  const [row] = await db
    .select({
      orderId: orders.id,
      shippingCity: orders.shippingCity,
      shippingCountry: orders.shippingCountry,
      createdAt: orders.createdAt
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(eq(orderItems.braceletId, braceletId))
    .limit(1);
  return row ?? null;
}
