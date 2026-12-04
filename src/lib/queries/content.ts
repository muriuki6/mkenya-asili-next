import { and, desc, eq, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { contentEntries, contentMedia } from "@/db/schema";
import type { ContentKind } from "@/db/schema";

/**
 * Public reads of editorial content.
 *
 * Every function here filters to what is actually live, and none of them takes
 * a status argument. That is deliberate: the public side of the platform must
 * not be able to ask for a draft, so there is no parameter to get wrong and no
 * caller who can pass one. Showing something unpublished is a mistake that gets
 * made once, in a page that forgot the filter; this way the mistake has nowhere
 * to be made.
 *
 * "Live" means status PUBLISHED, and for a scheduled entry, a publication date
 * that has arrived. The date comparison happens in the query, so nothing has to
 * run on a timer for a scheduled piece to appear on the day it was promised.
 */

/**
 * The single definition of "the public can see this".
 *
 * A scheduled entry stores its intended time in `publishedAt` and is therefore
 * excluded until the clock passes it. An entry published immediately stores the
 * moment it went live, which is already in the past, so it passes. `isNull` is
 * kept as a belt-and-braces case: a row with no date at all should be shown if it
 * is otherwise published, not silently hidden by a comparison against NULL.
 *
 * Exported so the curation read in `queries/featured.ts` filters by exactly this
 * and not by a second, subtly different definition. "Is it live?" is one question
 * with one answer; a second copy of the rule is a second answer waiting to
 * disagree.
 */
export const CONTENT_LIVE = and(
  eq(contentEntries.status, "PUBLISHED"),
  or(isNull(contentEntries.publishedAt), lte(contentEntries.publishedAt, new Date()))
);

const LIVE = CONTENT_LIVE;

export type PublicContentSummary = {
  id: string;
  slug: string;
  kind: ContentKind;
  title: string;
  summary: string;
  author: string;
  publishedAt: Date | null;
};

/** Published entries, newest first, optionally narrowed to one kind. */
export async function listPublishedContent(
  options: { kind?: ContentKind; limit?: number } = {}
): Promise<PublicContentSummary[]> {
  const limit = Math.min(Math.max(options.limit ?? 12, 1), 48);

  return db
    .select({
      id: contentEntries.id,
      slug: contentEntries.slug,
      kind: contentEntries.kind,
      title: contentEntries.title,
      summary: contentEntries.summary,
      author: contentEntries.author,
      publishedAt: contentEntries.publishedAt
    })
    .from(contentEntries)
    .where(options.kind ? and(LIVE, eq(contentEntries.kind, options.kind)) : LIVE)
    .orderBy(desc(contentEntries.publishedAt), desc(contentEntries.createdAt))
    .limit(limit);
}

export type JournalListItem = PublicContentSummary & {
  /** The entry's listing image (role FEATURED), if an editor attached one. */
  cover: { url: string; alt: string } | null;
};

/**
 * One page of the public journal, newest first, each with its listing image.
 *
 * Same live-only rule as everything else here. The image is the entry's single
 * FEATURED media row; an entry without one comes back with `cover: null` and the
 * page shows a plain tile, never a stock picture.
 */
export async function listJournalEntries(
  options: { kind?: ContentKind; page?: number; pageSize?: number } = {}
): Promise<JournalListItem[]> {
  const pageSize = Math.min(Math.max(options.pageSize ?? 10, 1), 48);
  const page = Math.max(options.page ?? 1, 1);

  const rows = await db
    .select({
      id: contentEntries.id,
      slug: contentEntries.slug,
      kind: contentEntries.kind,
      title: contentEntries.title,
      summary: contentEntries.summary,
      author: contentEntries.author,
      publishedAt: contentEntries.publishedAt,
      coverUrl: contentMedia.url,
      coverAlt: contentMedia.alt
    })
    .from(contentEntries)
    .leftJoin(
      contentMedia,
      and(eq(contentMedia.entryId, contentEntries.id), eq(contentMedia.role, "FEATURED"))
    )
    .where(options.kind ? and(LIVE, eq(contentEntries.kind, options.kind)) : LIVE)
    .orderBy(desc(contentEntries.publishedAt), desc(contentEntries.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const seen = new Set<string>();
  const out: JournalListItem[] = [];
  for (const r of rows) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    out.push({
      id: r.id,
      slug: r.slug,
      kind: r.kind,
      title: r.title,
      summary: r.summary,
      author: r.author,
      publishedAt: r.publishedAt,
      cover: r.coverUrl ? { url: r.coverUrl, alt: r.coverAlt || r.title } : null
    });
  }
  return out;
}

/** One published entry by its address. `null` for anything not live. */
export async function getPublishedContent(slug: string) {
  const [row] = await db
    .select()
    .from(contentEntries)
    .where(and(LIVE, eq(contentEntries.slug, slug)))
    .limit(1);

  return row ?? null;
}

/** More entries by the same author, excluding the one being read. */
export async function getRelatedContent(
  author: string,
  excludeId: string,
  limit = 3
): Promise<PublicContentSummary[]> {
  return db
    .select({
      id: contentEntries.id,
      slug: contentEntries.slug,
      kind: contentEntries.kind,
      title: contentEntries.title,
      summary: contentEntries.summary,
      author: contentEntries.author,
      publishedAt: contentEntries.publishedAt
    })
    .from(contentEntries)
    .where(and(LIVE, eq(contentEntries.author, author), sql`${contentEntries.id} <> ${excludeId}`))
    .orderBy(desc(contentEntries.publishedAt))
    .limit(limit);
}

/** How many entries are live, for the footer or an about page. */
export async function countPublishedContent(): Promise<number> {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(contentEntries)
    .where(LIVE);
  return Number(n);
}
