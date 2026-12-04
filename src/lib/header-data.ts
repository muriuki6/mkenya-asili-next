import "server-only";
import { getAllCollections, getShopListing } from "@/lib/queries/shop";
import { getAllCommunities } from "@/lib/queries/community";
import { getImpactSummary } from "@/lib/queries/impact";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import { listPublishedCollections, publishedCategoryNames } from "@/lib/queries/collections";
import { getDesignBadgeSets } from "@/lib/queries/shop-badges";
import { db } from "@/db/client";
import { designs } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { unstable_cache } from "next/cache";

/**
 * Everything the header's floating panels show.
 *
 * The header is a server component's only child, so it is also the cheapest
 * place in the app to answer "what should the nav know right now". Every field
 * below is read live from the same tables the section pages read, which is the
 * whole point: a menu that can promise a collection, a community or a figure
 * only does so because that thing exists in this application.
 *
 * Anything the panels cannot source from the database is absent from them
 * rather than invented. The Collection panel lists the sort orders and
 * collections the shop route actually accepts; the Communities panel links only
 * communities that are live, and names the rest as documented; the Impact panel
 * shows the same ledger split the Impact page shows.
 */

export type HeaderPiece = {
  /** The piece's id, for "Add to Cart". */
  id: string;
  code: string;
  designName: string;
  /** Comma-separated bead colour names, drawn as a strand by `Swatch`. */
  designColors: string;
  communityName: string;
  priceUSD: number;
  editionNumber: number;
  editionSize: number;
  /** The design's primary photograph, when one has been uploaded. Never a stand-in. */
  imageId: string | null;
  imageAlt: string;
};

/** A published collection, linked to its own page. */
export type HeaderCollection = {
  slug: string;
  label: string;
  /**
   * The cover photograph the collection's own card uses: the one chosen in admin, or
   * otherwise the first photographed design inside it. Null when there is none.
   */
  coverImageId: string | null;
  /** Pieces on sale in it right now. */
  pieceCount: number;
};

export type HeaderCommunity = {
  slug: string;
  name: string;
  county: string;
  status: string;
  /** Pieces on sale from this community right now, counted the way the shop counts them. */
  pieceCount: number;
};

export type HeaderImpact = {
  artisanUSD: number;
  platformUSD: number;
  communityUSD: number;
  totalUSD: number;
  makers: number;
  communities: number;
  /** Distinct Kenyan counties among the communities. */
  counties: number;
  sold: number;
};

/**
 * The products offered in the search panel. They are the designs the shop's own records call
 * popular (most sold, most saved, most viewed). When none has earned that yet the panel
 * shows the newest pieces under the honest heading "New Arrivals".
 */
export type HeaderPopular = { heading: "Popular Products" | "New Arrivals"; items: HeaderPiece[] };

export type HeaderData = {
  collections: string[];
  /** Published collections with their own pages (`/collections/[slug]`). */
  collectionLinks: HeaderCollection[];
  /** Published category names; the shop filters by them (`/shop?category=`). */
  categories: string[];
  pieces: HeaderPiece[];
  popular: HeaderPopular;
  communities: HeaderCommunity[];
  impact: HeaderImpact;
};

const FEATURED_COUNT = 3;
/** How many newest pieces are looked through to find the popular ones. */
const POPULAR_POOL = 24;

type ListingItem = Awaited<ReturnType<typeof getShopListing>>["items"][number];

/**
 * The search panel's products. Cached for five minutes: it needs a handful of queries (the
 * badge sets, a design lookup, the photographs) and the answer changes slowly, while the
 * header is rendered on every page.
 */
const getPopular = unstable_cache(
  async (): Promise<HeaderPopular> => {
    const [listing, badgeSets] = await Promise.all([
      getShopListing({ pageSize: POPULAR_POOL, sort: "newest" }),
      getDesignBadgeSets()
    ]);

    // Which of the newest pieces belong to a popular design (one row per design).
    const slugs = Array.from(new Set(listing.items.map((i) => i.designSlug)));
    const designRows = slugs.length
      ? await db.select({ id: designs.id, slug: designs.slug }).from(designs).where(inArray(designs.slug, slugs))
      : [];
    const designIdBySlug = new Map(designRows.map((d) => [d.slug, d.id]));
    const rank = (slug: string) => {
      const id = designIdBySlug.get(slug);
      if (!id) return 0;
      if (badgeSets.bestseller.has(id)) return 3;
      if (badgeSets.trending.has(id)) return 2;
      if (badgeSets.hot.has(id)) return 1;
      return 0;
    };
    const seen = new Set<string>();
    const unique = listing.items.filter((i) => (seen.has(i.designSlug) ? false : (seen.add(i.designSlug), true)));
    const popularItems = unique
      .map((i, idx) => ({ i, r: rank(i.designSlug), idx }))
      .filter((x) => x.r > 0)
      .sort((a, b) => b.r - a.r || a.idx - b.idx)
      .slice(0, FEATURED_COUNT)
      .map((x) => x.i);
    const shown = popularItems.length > 0 ? popularItems : unique.slice(0, FEATURED_COUNT);

    const photos = await getPrimaryImagesBySlug(shown.map((i) => i.designSlug));
    return {
      heading: popularItems.length > 0 ? "Popular Products" : "New Arrivals",
      items: shown.map((i) => toPiece(i, photos))
    };
  },
  ["header-popular"],
  { revalidate: 300 }
);

/** Pieces on sale per community slug, through the shop's own listing so the two always agree. Cached. */
const getCommunityCounts = unstable_cache(
  async (slugs: string[]): Promise<Record<string, number>> => {
    const entries = await Promise.all(
      slugs.map(async (slug) => [slug, (await getShopListing({ community: slug, pageSize: 1 })).totalCount] as const)
    );
    return Object.fromEntries(entries);
  },
  ["header-community-counts"],
  { revalidate: 300 }
);

function toPiece(i: ListingItem, photos: Awaited<ReturnType<typeof getPrimaryImagesBySlug>>): HeaderPiece {
  return {
    id: i.id,
    code: i.code,
    designName: i.designName,
    designColors: i.designColors,
    communityName: i.communityName,
    priceUSD: i.priceUSD,
    editionNumber: i.editionNumber,
    editionSize: i.editionSize,
    imageId: photos.get(i.designSlug)?.id ?? null,
    imageAlt: photos.get(i.designSlug)?.alt ?? ""
  };
}

export async function getHeaderData(): Promise<HeaderData> {
  const [collections, listing, allCommunities, summary, categories, publishedCollections, popular] = await Promise.all([
    getAllCollections(),
    getShopListing({ pageSize: FEATURED_COUNT, sort: "newest" }),
    getAllCommunities(),
    getImpactSummary(),
    publishedCategoryNames(),
    listPublishedCollections(),
    getPopular().catch((error: unknown): HeaderPopular => {
      console.error("[site-header] Could not load the search panel's products; showing none.", error);
      return { heading: "New Arrivals", items: [] };
    })
  ]);

  // One query for the photographs of the three pieces shown, none per piece.
  const photos = await getPrimaryImagesBySlug(listing.items.map((i) => i.designSlug));
  const counts = await getCommunityCounts(allCommunities.filter((c) => c.status === "ACTIVE").map((c) => c.slug)).catch(
    (): Record<string, number> => ({})
  );

  return {
    collections,
    collectionLinks: publishedCollections.map((c) => ({
      slug: c.slug,
      label: c.label,
      coverImageId: c.coverImageId,
      pieceCount: c.pieceCount
    })),
    categories,
    pieces: listing.items.map((i) => toPiece(i, photos)),
    popular,
    communities: allCommunities.map((c) => ({
      slug: c.slug,
      name: c.name,
      county: c.county,
      status: c.status,
      pieceCount: counts[c.slug] ?? 0
    })),
    impact: {
      artisanUSD: summary.totals.ARTISAN,
      platformUSD: summary.totals.PLATFORM,
      communityUSD: summary.totals.COMMUNITY,
      totalUSD: summary.grandTotal,
      makers: summary.artisansSupported,
      communities: summary.communitiesSupported,
      counties: new Set(allCommunities.map((c) => c.county.trim().toLowerCase()).filter(Boolean)).size,
      sold: summary.braceletsSold
    }
  };
}
