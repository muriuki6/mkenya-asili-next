import "server-only";
import { getAllCollections, getShopListing } from "@/lib/queries/shop";
import { getAllCommunities } from "@/lib/queries/community";
import { getImpactSummary } from "@/lib/queries/impact";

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
  code: string;
  designName: string;
  /** Comma-separated bead colour names, drawn as a strand by `Swatch`. */
  designColors: string;
  communityName: string;
  priceUSD: number;
  editionNumber: number;
  editionSize: number;
};

export type HeaderCommunity = {
  slug: string;
  name: string;
  county: string;
  status: string;
};

export type HeaderImpact = {
  artisanUSD: number;
  platformUSD: number;
  communityUSD: number;
  totalUSD: number;
  makers: number;
  communities: number;
  sold: number;
};

export type HeaderData = {
  collections: string[];
  pieces: HeaderPiece[];
  communities: HeaderCommunity[];
  impact: HeaderImpact;
};

const FEATURED_COUNT = 3;

export async function getHeaderData(): Promise<HeaderData> {
  const [collections, listing, allCommunities, summary] = await Promise.all([
    getAllCollections(),
    getShopListing({ pageSize: FEATURED_COUNT, sort: "newest" }),
    getAllCommunities(),
    getImpactSummary()
  ]);

  return {
    collections,
    pieces: listing.items.map((i) => ({
      code: i.code,
      designName: i.designName,
      designColors: i.designColors,
      communityName: i.communityName,
      priceUSD: i.priceUSD,
      editionNumber: i.editionNumber,
      editionSize: i.editionSize
    })),
    communities: allCommunities.map((c) => ({
      slug: c.slug,
      name: c.name,
      county: c.county,
      status: c.status
    })),
    impact: {
      artisanUSD: summary.totals.ARTISAN,
      platformUSD: summary.totals.PLATFORM,
      communityUSD: summary.totals.COMMUNITY,
      totalUSD: summary.grandTotal,
      makers: summary.artisansSupported,
      communities: summary.communitiesSupported,
      sold: summary.braceletsSold
    }
  };
}
