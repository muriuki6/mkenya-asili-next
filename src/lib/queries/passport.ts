import "server-only";
import { and, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { bracelets, designs, artisanProfiles, communities } from "@/db/schema";

/**
 * The public passport register.
 *
 * A passport is a public record that a piece exists, who made it and where it
 * came from. It is not a public record of who bought it. This query therefore
 * never selects `ownerId`, the order, the price paid, or any location — there
 * is nothing here to leak even if the page is scraped.
 *
 * Only ACTIVATED pieces are listed. A piece that is still in stock has no
 * passport yet, and a piece that is sold but not yet tapped has no story
 * written, so neither belongs in a register of passports.
 */

export type PassportEntry = {
  id: string;
  code: string;
  collection: string;
  editionNumber: number;
  editionSize: number;
  activatedAt: Date | null;
  design: { id: string; name: string; colors: string; story: string };
  artisan: { name: string; specialization: string };
  community: { name: string; slug: string; county: string };
};

export async function getPassportRegistry({
  search,
  community,
  page = 1,
  pageSize = 12
}: {
  search?: string;
  community?: string; // slug
  page?: number;
  pageSize?: number;
}) {
  const clauses: SQL[] = [eq(bracelets.status, "ACTIVATED")];

  if (community) {
    clauses.push(eq(communities.slug, community));
  }

  if (search?.trim()) {
    const term = `%${search.trim()}%`;
    clauses.push(
      or(
        like(bracelets.code, term),
        like(designs.name, term),
        like(artisanProfiles.name, term),
        like(communities.name, term),
        like(communities.county, term)
      )!
    );
  }

  const where = and(...clauses)!;

  const [rows, countRows, aggregate] = await Promise.all([
    db
      .select({
        id: bracelets.id,
        code: bracelets.code,
        collection: bracelets.collection,
        editionNumber: bracelets.editionNumber,
        editionSize: bracelets.editionSize,
        activatedAt: bracelets.activatedAt,
        design: { id: designs.id, name: designs.name, colors: designs.colors, story: designs.story },
        artisan: { name: artisanProfiles.name, specialization: artisanProfiles.specialization },
        community: {
          name: communities.name,
          slug: communities.slug,
          county: communities.county
        }
      })
      .from(bracelets)
      .innerJoin(designs, eq(bracelets.designId, designs.id))
      .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
      .innerJoin(communities, eq(bracelets.communityId, communities.id))
      .where(where)
      .orderBy(desc(bracelets.activatedAt), desc(bracelets.createdAt))
      .limit(pageSize)
      .offset((Math.max(1, page) - 1) * pageSize),

    db
      .select({ count: sql<number>`count(*)` })
      .from(bracelets)
      .innerJoin(designs, eq(bracelets.designId, designs.id))
      .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
      .innerJoin(communities, eq(bracelets.communityId, communities.id))
      .where(where),

    // Register-wide totals, shown once at the top of the page.
    db
      .select({
        total: sql<number>`count(*)`,
        communities: sql<number>`count(distinct ${communities.id})`,
        artisans: sql<number>`count(distinct ${artisanProfiles.id})`
      })
      .from(bracelets)
      .innerJoin(artisanProfiles, eq(bracelets.artisanId, artisanProfiles.id))
      .innerJoin(communities, eq(bracelets.communityId, communities.id))
      .where(eq(bracelets.status, "ACTIVATED"))
  ]);

  const totalCount = Number(countRows[0]?.count ?? 0);
  const [stats] = aggregate;

  return {
    items: rows,
    totalCount,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    page: Math.max(1, page),
    issuedTotal: Number(stats?.total ?? 0),
    communityTotal: Number(stats?.communities ?? 0),
    artisanTotal: Number(stats?.artisans ?? 0)
  };
}

/** Communities that have at least one activated passport, for the filter rail. */
export async function getPassportCommunities() {
  const rows = await db
    .selectDistinct({
      name: communities.name,
      slug: communities.slug,
      county: communities.county
    })
    .from(bracelets)
    .innerJoin(communities, eq(bracelets.communityId, communities.id))
    .where(eq(bracelets.status, "ACTIVATED"))
    .orderBy(communities.name);
  return rows;
}
