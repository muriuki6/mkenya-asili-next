import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { contentEntries, contentMedia, featuredSlots } from "@/db/schema";
import { CONTENT_LIVE } from "./content";
import type { ContentKind } from "@/db/schema";

/**
 * The public read of what has been promoted.
 *
 * This is the other half of `src/lib/admin/featured.ts`. The console can only
 * record an intention; this is where that intention either becomes true or
 * quietly stops being true, and the difference between the two is decided here
 * rather than by anything the administrator did.
 *
 * Three things are filtered, and all three are necessary:
 *
 *  - **The slot must be active.** A curator switching something off is the
 *    ordinary way of retiring a promotion without losing the curation.
 *
 *  - **The entry must be live right now** — `CONTENT_LIVE`, the same condition
 *    the journal listing uses, rather than a second definition of it. Promoting
 *    a story and then archiving it must stop the promotion, with nobody having to
 *    remember to unpromote it.
 *
 *  - **The slot must still point at that entry**, which `innerJoin` gives us for
 *    free: a slot whose target has been deleted joins to nothing and drops out.
 *
 * So the count a homepage shows is the number of promotions actually being made,
 * not the number somebody curated. When they disagree, this side is right.
 */

export type FeaturedStory = {
  id: string;
  slug: string;
  kind: ContentKind;
  title: string;
  summary: string;
  author: string;
  publishedAt: Date | null;
  /** The editorial note the curator wrote beside it, if any. */
  note: string | null;
  cover: { url: string; alt: string } | null;
};

/**
 * The promoted stories, in the order the curator put them.
 *
 * `position` is the whole point of the table, so it leads the sort. The id is a
 * tiebreaker because `position` is only unique per slot by convention — after a
 * removal the numbering is renormalised, but a tie must still not be able to make
 * the order of a homepage change between two requests.
 */
export async function getFeaturedStories(limit = 3): Promise<FeaturedStory[]> {
  const capped = Math.min(Math.max(limit, 1), 6);

  const rows = await db
    .select({
      id: contentEntries.id,
      slug: contentEntries.slug,
      kind: contentEntries.kind,
      title: contentEntries.title,
      summary: contentEntries.summary,
      author: contentEntries.author,
      publishedAt: contentEntries.publishedAt,
      note: featuredSlots.note,
      coverUrl: contentMedia.url,
      coverAlt: contentMedia.alt
    })
    .from(featuredSlots)
    .innerJoin(contentEntries, eq(featuredSlots.entityId, contentEntries.id))
    .leftJoin(
      contentMedia,
      and(
        eq(contentMedia.entryId, contentEntries.id),
        eq(contentMedia.role, "FEATURED")
      )
    )
    .where(and(eq(featuredSlots.slot, "STORY"), eq(featuredSlots.active, true), CONTENT_LIVE))
    .orderBy(asc(featuredSlots.position), asc(featuredSlots.id))
    .limit(capped);

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    title: row.title,
    summary: row.summary,
    author: row.author,
    publishedAt: row.publishedAt,
    note: row.note,
    cover: row.coverUrl ? { url: row.coverUrl, alt: row.coverAlt || row.title } : null
  }));
}

/**
 * Promoted pieces, by their collection rather than one by one.
 *
 * Only used for the "shop this collection" band, where naming the collection is
 * the point. A single promoted *piece* has no public list of its own to appear in
 * — the shop filters by collection, not by bracelet — so the piece slots exist in
 * the console for a link somebody can share, not for a band on the homepage.
 */
export async function getFeaturedCollectionNames(limit = 3): Promise<string[]> {
  const rows = await db
    .select({ entityId: featuredSlots.entityId })
    .from(featuredSlots)
    .where(and(eq(featuredSlots.slot, "COLLECTION"), eq(featuredSlots.active, true)))
    .orderBy(asc(featuredSlots.position), asc(featuredSlots.id))
    .limit(Math.min(Math.max(limit, 1), 6));

  return rows.map((r) => r.entityId);
}

/** Whether anything is promoted, so a page can say so or stay quiet. */
export async function countFeaturedStories(): Promise<number> {
  const rows = await db
    .select({ id: contentEntries.id })
    .from(featuredSlots)
    .innerJoin(contentEntries, eq(featuredSlots.entityId, contentEntries.id))
    .where(and(eq(featuredSlots.slot, "STORY"), eq(featuredSlots.active, true), CONTENT_LIVE));

  return rows.length;
}
