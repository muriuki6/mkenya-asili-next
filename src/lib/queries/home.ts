import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  bracelets,
  designs,
  artisanProfiles,
  communities,
  storyUnlocks,
  journeyEvents,
  orderItems,
  ledgerEntries
} from "@/db/schema";

const featuredSelect = {
  id: bracelets.id,
  code: bracelets.code,
  collection: bracelets.collection,
  editionNumber: bracelets.editionNumber,
  editionSize: bracelets.editionSize,
  createdAt: bracelets.createdAt,
  designName: designs.name,
  designColors: designs.colors,
  designStory: designs.story,
  designSymbolic: designs.symbolicPatterns,
  designTradition: designs.livingTradition,
  artisanName: artisanProfiles.name,
  communityName: communities.name,
  communitySlug: communities.slug,
  county: communities.county
};

/**
 * The row `getFeaturedBracelet` returns.
 *
 * Spelled out as a nullable row type rather than left to inference, because
 * inference gets this wrong in the dangerous direction: Drizzle types the
 * destructured element of a `.limit(1)` query as the row type rather than
 * `row | undefined`, so the `?? null` in the function body looks like dead code
 * to the compiler and the inferred return type loses its `| null`. Callers then
 * write `let x: ReturnType<typeof getFeaturedBracelet> = null` and get an error
 * about a null that the type system insisted could never happen — or, worse,
 * skip the empty check because the type says the value is always present.
 *
 * The query genuinely can return nothing, so the type says so.
 */
type FeaturedBracelet = {
  id: string;
  code: string;
  collection: string;
  editionNumber: number;
  editionSize: number;
  createdAt: Date;
  designName: string;
  designColors: string;
  designStory: string;
  designSymbolic: string;
  designTradition: string;
  artisanName: string;
  communityName: string;
  communitySlug: string;
  county: string;
};

/**
 * The homepage hero features a real bracelet from the database (never
 * invented data) — preferring one that's already been activated, so the
 * passport it links to is fully populated.
 */
export async function getFeaturedBracelet(): Promise<FeaturedBracelet | null> {
  const base = () =>
    db
      .select(featuredSelect)
      .from(bracelets)
      .innerJoin(designs, eq(bracelets.designId, designs.id))
      .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
      .innerJoin(communities, eq(bracelets.communityId, communities.id));

  const [activated] = await base().where(eq(bracelets.status, "ACTIVATED")).limit(1);
  if (activated) return activated;
  const [any] = await base().limit(1);
  return any ?? null;
}

export type FeaturedStory = {
  artisan: {
    name: string;
    origin: string;
    specialization: string;
    yearsActive: number;
    piecesMade: number;
    countriesReached: number;
    quote: string;
    bio: string;
  } | null;
  community: {
    slug: string;
    name: string;
    county: string;
    summary: string;
  } | null;
  /** How many story unlocks this piece carries — photo, audio, video captured. */
  storyCount: number;
  /** How many places it has been recorded passing through. */
  journeyCount: number;
  /** The ledger, summed by bucket, for this piece only. */
  ledger: { bucket: string; totalUSD: number }[];
};

/**
 * The rest of the featured piece's passport, for the story section: who made
 * it, where it came from, what was captured, and what its sale actually paid
 * out. Every field is a real record. Nothing here is written for effect.
 */
export async function getFeaturedStory(braceletId: string | undefined | null): Promise<FeaturedStory | null> {
  if (!braceletId) return null;

  const [artisan] = await db
    .select({
      name: artisanProfiles.name,
      origin: artisanProfiles.origin,
      specialization: artisanProfiles.specialization,
      yearsActive: artisanProfiles.yearsActive,
      piecesMade: artisanProfiles.piecesMade,
      countriesReached: artisanProfiles.countriesReached,
      quote: artisanProfiles.quote,
      bio: artisanProfiles.bio
    })
    .from(artisanProfiles)
    .innerJoin(bracelets, eq(bracelets.artisanId, artisanProfiles.id))
    .where(eq(bracelets.id, braceletId))
    .limit(1);

  const [community] = await db
    .select({
      slug: communities.slug,
      name: communities.name,
      county: communities.county,
      summary: communities.summary
    })
    .from(communities)
    .innerJoin(bracelets, eq(bracelets.communityId, communities.id))
    .where(eq(bracelets.id, braceletId))
    .limit(1);

  const [story] = await db
    .select({ n: sql<number>`count(*)` })
    .from(storyUnlocks)
    .where(eq(storyUnlocks.braceletId, braceletId));

  const [journey] = await db
    .select({ n: sql<number>`count(*)` })
    .from(journeyEvents)
    .where(eq(journeyEvents.braceletId, braceletId));

  const ledger = await db
    .select({ bucket: ledgerEntries.bucket, totalUSD: sql<number>`sum(${ledgerEntries.amountUSD})` })
    .from(ledgerEntries)
    .innerJoin(orderItems, eq(ledgerEntries.orderItemId, orderItems.id))
    .where(eq(orderItems.braceletId, braceletId))
    .groupBy(ledgerEntries.bucket);

  return {
    artisan: artisan ?? null,
    community: community ?? null,
    storyCount: Number(story?.n ?? 0),
    journeyCount: Number(journey?.n ?? 0),
    ledger: ledger.map((l) => ({ bucket: l.bucket, totalUSD: Number(l.totalUSD ?? 0) }))
  };
}


/** Real min/max price across bracelets currently in stock, for the split calculator. */
export async function getPriceRange() {
  const [row] = await db
    .select({
      minUSD: sql<number>`min(${bracelets.priceUSD})`,
      maxUSD: sql<number>`max(${bracelets.priceUSD})`,
      minKES: sql<number>`min(${bracelets.priceKES})`,
      maxKES: sql<number>`max(${bracelets.priceKES})`
    })
    .from(bracelets)
    .where(eq(bracelets.status, "IN_STOCK"));

  const minUSD = Number(row?.minUSD) || 30;
  const maxUSD = Number(row?.maxUSD) || 50;
  return {
    minUSD,
    maxUSD: maxUSD > minUSD ? maxUSD : minUSD + 10,
    minKES: Number(row?.minKES) || 1500,
    maxKES: Number(row?.maxKES) > Number(row?.minKES) ? Number(row?.maxKES) : (Number(row?.minKES) || 1500) + 500
  };
}
