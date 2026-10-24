import { designLive } from "@/lib/catalogue";
import "server-only";
import { and, asc, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, designs, artisanProfiles, communities } from "@/db/schema";
import { publishedCollectionTitles } from "@/lib/queries/collections";

export type ShopSort = "newest" | "price_asc" | "price_desc" | "name_asc";

export type ShopFilters = {
  search?: string;
  community?: string; // slug
  collection?: string;
  category?: string; // designs.category
  sort?: ShopSort;
  page?: number;
  pageSize?: number;
};

const SORTERS: Record<ShopSort, SQL> = {
  newest: desc(bracelets.createdAt),
  price_asc: asc(bracelets.priceUSD),
  price_desc: desc(bracelets.priceUSD),
  name_asc: asc(designs.name)
};

function buildWhere(f: ShopFilters, communityId?: string) {
  const clauses = [eq(bracelets.status, "IN_STOCK"), designLive()!];

  if (communityId) clauses.push(eq(bracelets.communityId, communityId));
  if (f.collection) clauses.push(eq(bracelets.collection, f.collection));
  if (f.category) clauses.push(eq(designs.category, f.category));

  if (f.search?.trim()) {
    const term = `%${f.search.trim()}%`;
    clauses.push(
      or(
        like(designs.name, term),
        like(artisanProfiles.name, term),
        like(communities.name, term),
        like(bracelets.code, term)
      )!
    );
  }

  return and(...clauses)!;
}

export async function getShopListing(filters: ShopFilters) {
  const pageSize = filters.pageSize ?? 8;
  const page = Math.max(1, filters.page ?? 1);
  const sort = SORTERS[filters.sort ?? "newest"];

  let communityId: string | undefined;
  if (filters.community) {
    const [c] = await db
      .select({ id: communities.id })
      .from(communities)
      .where(eq(communities.slug, filters.community))
      .limit(1);
    communityId = c?.id;
    if (!communityId) {
      return { items: [], totalCount: 0, totalPages: 0, page };
    }
  }

  const where = buildWhere(filters, communityId);

  const baseQuery = db
    .select({
      id: bracelets.id,
      code: bracelets.code,
      priceUSD: bracelets.priceUSD,
      stock: sql<number>`case when ${bracelets.status} = 'IN_STOCK' then 1 else 0 end`,
      editionNumber: bracelets.editionNumber,
      editionSize: bracelets.editionSize,
      collection: bracelets.collection,
      createdAt: bracelets.createdAt,
      designName: designs.name,
      designSlug: designs.slug,
      designColors: designs.colors,
      artisanName: artisanProfiles.name,
      communityName: communities.name,
      communitySlug: communities.slug
    })
    .from(bracelets)
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
    .innerJoin(communities, eq(bracelets.communityId, communities.id))
    .where(where);

  const [items, countRows] = await Promise.all([
    baseQuery
      .orderBy(sort)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ count: sql<number>`count(*)` })
      .from(bracelets)
      .innerJoin(designs, eq(bracelets.designId, designs.id))
      .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
      .innerJoin(communities, eq(bracelets.communityId, communities.id))
      .where(where)
  ]);

  const totalCount = Number(countRows[0]?.count ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return { items, totalCount, totalPages, page };
}

/** Collection names offered by the shop filter: the published, managed ones. */
export async function getAllCollections(): Promise<string[]> {
  return publishedCollectionTitles();
}
