import "server-only";
import { and, asc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db/client";
import {
  artisanProfiles,
  bracelets,
  collections as collectionsTable,
  communities,
  contentEntries,
  designs
} from "@/db/schema";
import { designLive } from "@/lib/catalogue";
import { cleanQuery, containsPattern, MIN_SUGGEST_LENGTH } from "@/lib/search-query";
import { likeEsc } from "@/lib/search-sql";

export type SearchProduct = {
  id: string;
  name: string;
  slug: string;
  /** The code of the first piece of this design that is on sale, if any. */
  code: string | null;
  artisanName: string;
  communityName: string;
};

export type SearchResults = {
  products: SearchProduct[];
  artisans: { id: string; name: string }[];
  communities: { id: string; name: string; slug: string }[];
  stories: { id: string; title: string; slug: string }[];
  collections: { id: string; title: string; slug: string }[];
};

const EMPTY: SearchResults = { products: [], artisans: [], communities: [], stories: [], collections: [] };

/**
 * Everything a visitor may find by typing.
 *
 * Only things the public can already see are returned:
 *  - designs that are live (published, not scheduled for later);
 *  - artisans who have at least one live design (an artisan with nothing on
 *    sale has no public page and is not listed);
 *  - communities that are ACTIVE (the ones the Communities menu links);
 *  - published journal entries and published collections.
 * Pieces are resolved to a piece code so a result can link to `/shop/{code}`.
 */
export async function globalSearch(query: string, limit = 12): Promise<SearchResults> {
  const q = cleanQuery(query);
  if (!q) return EMPTY;
  const pattern = containsPattern(q);

  const designRows = await db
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
    .where(and(designLive(), or(likeEsc(designs.name, pattern), likeEsc(designs.story, pattern))))
    .limit(limit);

  // One query for every design's first available piece, not one per result.
  const codeByDesign = new Map<string, string>();
  if (designRows.length > 0) {
    const pieces = await db
      .select({ designId: bracelets.designId, code: bracelets.code })
      .from(bracelets)
      .where(
        and(
          inArray(
            bracelets.designId,
            designRows.map((d) => d.id)
          ),
          eq(bracelets.status, "IN_STOCK")
        )
      )
      .orderBy(asc(bracelets.code));
    for (const p of pieces) if (!codeByDesign.has(p.designId)) codeByDesign.set(p.designId, p.code);
  }

  const [artisans, communitiesRes, stories, collectionRows] = await Promise.all([
    db
      .selectDistinct({ id: artisanProfiles.id, name: artisanProfiles.name })
      .from(artisanProfiles)
      .innerJoin(designs, eq(designs.artisanId, artisanProfiles.id))
      .where(and(designLive(), likeEsc(artisanProfiles.name, pattern)))
      .limit(limit),
    db
      .select({ id: communities.id, name: communities.name, slug: communities.slug })
      .from(communities)
      .where(and(eq(communities.status, "ACTIVE"), or(likeEsc(communities.name, pattern), likeEsc(communities.summary, pattern))))
      .limit(limit),
    db
      .select({ id: contentEntries.id, title: contentEntries.title, slug: contentEntries.slug })
      .from(contentEntries)
      .where(and(eq(contentEntries.status, "PUBLISHED"), likeEsc(contentEntries.title, pattern)))
      .limit(limit),
    db
      .select({ id: collectionsTable.id, title: collectionsTable.title, slug: collectionsTable.slug })
      .from(collectionsTable)
      .where(and(eq(collectionsTable.status, "PUBLISHED"), likeEsc(collectionsTable.title, pattern)))
      .orderBy(asc(collectionsTable.position))
      .limit(limit)
  ]);

  return {
    products: designRows.map((d) => ({ ...d, code: codeByDesign.get(d.id) ?? null })),
    artisans,
    communities: communitiesRes,
    stories,
    collections: collectionRows
  };
}

/** A link in the search panel. Only public fields: a label, a hint and a URL. */
export type Suggestion = { label: string; meta?: string; href: string };

export type SuggestResult = {
  query: string;
  pieces: Suggestion[];
  communities: Suggestion[];
  collections: Suggestion[];
  stories: Suggestion[];
};

export const NO_SUGGESTIONS = (query: string): SuggestResult => ({
  query,
  pieces: [],
  communities: [],
  collections: [],
  stories: []
});

/** The few results the search panel shows while someone is still typing. */
export async function suggestSearch(input: unknown, perGroup = 5): Promise<SuggestResult> {
  const q = cleanQuery(input);
  if (q.length < MIN_SUGGEST_LENGTH) return NO_SUGGESTIONS(q);

  const r = await globalSearch(q, perGroup);
  return {
    query: q,
    pieces: r.products.map((p) => ({
      label: p.name,
      meta: `${p.artisanName} · ${p.communityName}`,
      href: p.code ? `/shop/${encodeURIComponent(p.code)}` : `/shop?q=${encodeURIComponent(p.name)}`
    })),
    communities: r.communities.map((c) => ({ label: c.name, href: `/communities/${encodeURIComponent(c.slug)}` })),
    collections: r.collections.map((c) => ({ label: c.title, href: `/collections/${encodeURIComponent(c.slug)}` })),
    stories: r.stories.map((s) => ({ label: s.title, href: `/journal/${encodeURIComponent(s.slug)}` }))
  };
}
