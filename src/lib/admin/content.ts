import "server-only";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { contentEntries, contentMedia } from "@/db/schema";
import { assertPermission } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import type { ContentKind, ContentStatus } from "@/db/schema";

/**
 * Editorial content: stories, articles, culture, heritage, destinations.
 *
 * The same rules as the stock module, for the same reason — the permission
 * check, the invariant and the audit write sit together next to the write they
 * protect, so a server action cannot skip any of them by calling in from
 * somewhere else.
 *
 * Two things are enforced here that a CRUD screen would otherwise get wrong:
 *
 *  - **The slug is the URL and it is immutable once published.** Editing a
 *    published entry's slug would break every link to it, and search results,
 *    and anything already shared. Drafts are editable because nothing has
 *    pointed at them yet.
 *
 *  - **`content.publish` is a different power from `content.update`.** A draft
 *    can be rewritten indefinitely; putting it in front of customers is a
 *    decision about publication, and the two are separate entries in the
 *    authority table for exactly that reason.
 */

export class ContentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ContentError";
  }
}

function fail(message: string): never {
  throw new ContentError(message);
}

export const CONTENT_KINDS: { key: ContentKind; label: string }[] = [
  { key: "STORY", label: "Story" },
  { key: "ARTICLE", label: "Article" },
  { key: "CULTURE", label: "Culture" },
  { key: "HERITAGE", label: "Heritage" },
  { key: "DESTINATION", label: "Destination" },
  { key: "ARTISAN_STORY", label: "Artisan story" },
  { key: "COMMUNITY_STORY", label: "Community story" }
];

export const CONTENT_STATUSES: { key: ContentStatus; label: string }[] = [
  { key: "DRAFT", label: "Draft" },
  { key: "IN_REVIEW", label: "In review" },
  { key: "SCHEDULED", label: "Scheduled" },
  { key: "PUBLISHED", label: "Published" },
  { key: "ARCHIVED", label: "Archived" }
];

export const isContentKind = (v: string): v is ContentKind =>
  CONTENT_KINDS.some((k) => k.key === v);

export const isContentStatus = (v: string): v is ContentStatus =>
  CONTENT_STATUSES.some((s) => s.key === v);

/**
 * Turn a title into a URL fragment.
 *
 * Deliberately conservative: letters, digits and hyphens, single hyphens
 * between words, no trailing hyphen. Accented and non-Latin characters are
 * transliterated only where the platform already has a mapping and otherwise
 * dropped, so a title in an unfamiliar script does not produce a slug of empty
 * separators. A person always overrides this by typing their own.
 */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/** Reject a slug that is empty, malformed, or already taken by another entry. */
async function assertSlugAvailable(slug: string, exceptEntryId?: string): Promise<string> {
  const clean = slugify(slug);
  if (!clean) fail("The title produced an empty web address. Give the entry a web address directly.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(clean)) {
    fail("A web address may only use lowercase letters, numbers and single hyphens.");
  }

  const [clash] = await db
    .select({ id: contentEntries.id })
    .from(contentEntries)
    .where(eq(contentEntries.slug, clean))
    .limit(1);

  if (clash && clash.id !== exceptEntryId) {
    fail(`The address /${clean} is already used by another entry.`);
  }
  return clean;
}

export type ContentInput = {
  slug?: string;
  kind: ContentKind;
  title: string;
  summary: string;
  body: string;
  communityId?: string | null;
  artisanId?: string | null;
  author: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoCanonical?: string | null;
};

/** A validated entry: the same input, with `slug` guaranteed present. */
type Validated = Omit<ContentInput, "slug"> & { slug?: string };

/** The checks every draft must pass, whether it is being created or edited. */
function validate(input: ContentInput): Validated {
  const title = input.title.trim();
  if (title.length < 3) fail("Give the entry a title.");
  if (title.length > 160) fail("The title is too long.");
  if (input.summary.trim().length < 10) fail("Write a short standfirst for listings.");
  if (input.body.trim().length < 30) fail("The body is too short to publish as it stands.");
  if (input.author.trim().length < 2) fail("Who is this credited to?");

  const canonical = input.seoCanonical?.trim();
  if (canonical && !/^https?:\/\/.+/.test(canonical)) {
    fail("A canonical address has to start with http:// or https://");
  }

  return {
    ...input,
    title,
    summary: input.summary.trim(),
    body: input.body.trim(),
    author: input.author.trim(),
    seoTitle: input.seoTitle?.trim() || null,
    seoDescription: input.seoDescription?.trim() || null,
    seoCanonical: canonical || null
  };
}

async function findEntry(id: string) {
  const [row] = await db.select().from(contentEntries).where(eq(contentEntries.id, id)).limit(1);
  if (!row) fail("That entry no longer exists.");
  return row;
}

export async function createContent(
  input: ContentInput
): Promise<{ id: string; slug: string }> {
  const acting = await assertPermission("content.create");
  const clean = validate(input);
  const slug = await assertSlugAvailable(clean.slug?.trim() || clean.title);

  const [created] = await db
    .insert(contentEntries)
    .values({
      slug,
      kind: clean.kind,
      title: clean.title,
      summary: clean.summary,
      body: clean.body,
      communityId: clean.communityId ?? null,
      artisanId: clean.artisanId ?? null,
      author: clean.author,
      seoTitle: clean.seoTitle,
      seoDescription: clean.seoDescription,
      seoCanonical: clean.seoCanonical,
      // Status is not settable here. A new entry is always a draft, even if the
      // form contained "published" — publication is a separate act with its own
      // permission, and letting create set it would route around that.
      status: "DRAFT",
      createdBy: acting.user.id,
      updatedBy: acting.user.id
    })
    .returning({ id: contentEntries.id, slug: contentEntries.slug });

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "content",
    resourceId: created.id,
    action: "create",
    after: { title: clean.title, slug, kind: clean.kind, status: "DRAFT" }
  });

  return created;
}

export async function updateContent(id: string, input: ContentInput): Promise<void> {
  const acting = await assertPermission("content.update");
  const existing = await findEntry(id);
  const clean = validate(input);

  // The slug is frozen once the entry is public. A draft can still be renamed,
  // because nothing has linked to it yet.
  if (existing.status === "PUBLISHED" || existing.status === "ARCHIVED") {
    if (clean.slug && clean.slug.trim() !== existing.slug) {
      fail("A published entry keeps its web address. Duplicate it to start a new one.");
    }
    clean.slug = existing.slug;
  } else {
    clean.slug = await assertSlugAvailable(clean.slug?.trim() || clean.title, id);
  }

  await db
    .update(contentEntries)
    .set({
      slug: clean.slug,
      kind: clean.kind,
      title: clean.title,
      summary: clean.summary,
      body: clean.body,
      communityId: clean.communityId ?? null,
      artisanId: clean.artisanId ?? null,
      author: clean.author,
      seoTitle: clean.seoTitle,
      seoDescription: clean.seoDescription,
      seoCanonical: clean.seoCanonical,
      updatedBy: acting.user.id,
      updatedAt: new Date()
    })
    .where(eq(contentEntries.id, id));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "content",
    resourceId: id,
    action: "update",
    before: { title: existing.title, slug: existing.slug, status: existing.status },
    after: { title: clean.title, slug: clean.slug }
  });
}

/**
 * Move an entry to a new status.
 *
 * Publishing is separated from editing, so this is where the checks that only
 * matter to something the public can see live:
 *
 *  - a scheduled entry needs a date in the future, or it is a lie about when
 *    it appears;
 *  - publishing needs `content.publish`, not just `content.update`;
 *  - `publishedAt` is set on the transition to PUBLISHED and preserved after,
 *    so unpublishing and republishing does not make an old piece look new.
 */
export async function setContentStatus(
  id: string,
  status: ContentStatus,
  scheduledFor?: Date | null
): Promise<void> {
  const entry = await findEntry(id);

  // One assert for the transition, chosen by what it does rather than a blanket
  // "content.update" — otherwise `content.update` alone would publish.
  const permission =
    status === "PUBLISHED" || status === "SCHEDULED" ? "content.publish" : "content.update";
  const acting = await assertPermission(permission);

  if (status === "SCHEDULED") {
    if (!scheduledFor) fail("Choose the date and time this should appear.");
    if (scheduledFor.getTime() <= Date.now()) {
      fail("A scheduled entry has to be dated in the future. Publish it now instead.");
    }
  }

  if (status === "PUBLISHED") {
    // Refuse to publish something that would render as an empty page. The same
    // checks as `validate`, re-run at the moment of publication rather than
    // trusted from whenever it was last saved.
    const problems = publishBlocker(entry);
    if (problems.length > 0) fail(problems[0]);
  }

  await db
    .update(contentEntries)
    .set({
      status,
      publishedAt:
        status === "PUBLISHED" ? entry.publishedAt ?? new Date() : entry.publishedAt,
      updatedBy: acting.user.id,
      updatedAt: new Date()
    })
    .where(eq(contentEntries.id, id));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "content",
    resourceId: id,
    action: "update",
    before: { status: entry.status },
    after: { status, scheduledFor: scheduledFor?.toISOString() ?? null }
  });
}

/**
 * What would stop this entry going live, if anything.
 *
 * Returned as a list rather than a thrown error so the editing screen can show
 * every problem at once. Publishing a piece and discovering it also needs a
 * standfirst is the kind of round trip that makes people give up.
 */
export function publishBlocker(entry: {
  title: string;
  summary: string;
  body: string;
  author: string;
}): string[] {
  const problems: string[] = [];
  if (entry.title.trim().length < 3) problems.push("The title is missing or too short.");
  if (entry.summary.trim().length < 10) problems.push("A standfirst of at least a few words is needed.");
  if (entry.body.trim().length < 30) problems.push("The body is too short to publish.");
  if (entry.author.trim().length < 2) problems.push("Nobody is credited as the author.");
  return problems;
}

/**
 * Delete an entry.
 *
 * Refuses on anything that has been published, whatever its current status.
 * A published address is out in the world — in search results, in someone's
 * bookmark, in a newsletter — and removing the row turns every one of those
 * into a 404. Archiving is the reversible way to take something down; deletion
 * is for drafts that were never seen.
 */
export async function deleteContent(id: string): Promise<void> {
  const acting = await assertPermission("content.delete");
  const entry = await findEntry(id);

  if (entry.status === "PUBLISHED" || entry.status === "ARCHIVED" || entry.publishedAt) {
    fail("This has been published, so it can be archived but not deleted. The address stays live.");
  }

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(contentMedia)
    .where(eq(contentMedia.entryId, id));

  await db.delete(contentEntries).where(eq(contentEntries.id, id));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "content",
    resourceId: id,
    action: "delete",
    before: { title: entry.title, slug: entry.slug, mediaCount: Number(n) }
  });
}

/** Everything an editor needs, including what is still wrong with a draft. */
export async function getContentEntry(id: string) {
  const entry = await findEntry(id);
  return { ...entry, blockers: publishBlocker(entry) };
}

// ---------------------------------------------------------------------
// Media
//
// The cover image is the one thing on this screen a customer sees before they
// read a word, and it is also the thing with no write path at all until now:
// `listContent` has always read it and `deleteContent` has always cascaded it,
// so the listing rendered a permanent "no cover image" placeholder. The rules
// below are the ones that make the table trustworthy.
// ---------------------------------------------------------------------

export type ContentMediaRole = "FEATURED" | "GALLERY";

/**
 * What a media URL may be.
 *
 * A path served from this origin, or an ordinary http(s) address. Everything
 * else is refused — `javascript:` and `data:` in particular, because the value
 * is typed by an editor and rendered straight into an `<img src>` and an
 * `href`. This is not an attempt to be exhaustive about image formats; it is the
 * check that the value is an image location and nothing else.
 */
function assertMediaUrl(raw: string): string {
  const url = raw.trim();
  if (!url) fail("Give the image a location.");
  if (url.startsWith("/")) {
    // Reject protocol-relative URLs: `//evil.example/x.jpg` is a full origin,
    // not a path, and would otherwise pass a naive "starts with /" test.
    if (url.startsWith("//")) fail("That is a full address, not a path on this site.");
    return url;
  }
  if (!/^https?:\/\/[^\s]+$/i.test(url)) {
    fail("An image has to be a path on this site, or an http:// or https:// address.");
  }
  return url;
}

/**
 * Alt text is required, not optional.
 *
 * The whole photographic library on this platform is hand-credited and
 * hand-described — see `src/lib/media.ts` — and this is the same standard. An
 * image with no description is invisible to a screen reader and to anyone
 * searching, and "the photograph" is not a description.
 */
function assertMediaAlt(raw: string): string {
  const alt = raw.trim();
  if (alt.length < 3) fail("Describe the image — alt text is required, not optional.");
  if (alt.length > 300) fail("The description is too long.");
  return alt;
}

export type MediaInput = {
  url: string;
  alt: string;
  caption?: string | null;
};

/** The media on an entry, featured first, then in the editor's own order. */
export async function listContentMedia(entryId: string) {
  return db
    .select()
    .from(contentMedia)
    .where(eq(contentMedia.entryId, entryId))
    .orderBy(desc(contentMedia.role), asc(contentMedia.position), asc(contentMedia.createdAt));
}

/**
 * The permission a given media write needs.
 *
 * Editing a draft's media is `content.update`. Changing the cover of an entry
 * that is already published is a different act: that image is what customers
 * see in a listing right now, so it is the same separation as drafting a piece
 * versus deciding it may be offered, and it asks for `content.publish` for the
 * same reason. Gallery images below the fold are not the thing being published.
 */
function mediaPermission(entry: { status: ContentStatus }, role: ContentMediaRole) {
  const isLive = entry.status === "PUBLISHED" || entry.status === "SCHEDULED";
  return isLive && role === "FEATURED" ? "content.publish" : "content.update";
}

/**
 * Set the entry's cover image, replacing whatever was there.
 *
 * One `FEATURED` per entry is an invariant, not a preference: `listContent`
 * folds the featured rows into a map keyed by entry, so a second one would make
 * the listing show an image that depends on row order. Setting the cover
 * demotes the previous one inside the same transaction, so there is no window
 * in which an entry has two covers or none.
 */
export async function setContentCover(entryId: string, input: MediaInput): Promise<void> {
  const entry = await findEntry(entryId);
  const acting = await assertPermission(mediaPermission(entry, "FEATURED"));
  const url = assertMediaUrl(input.url);
  const alt = assertMediaAlt(input.alt);
  const caption = input.caption?.trim() || null;

  const previous = await db
    .select({ id: contentMedia.id, url: contentMedia.url, alt: contentMedia.alt })
    .from(contentMedia)
    .where(and(eq(contentMedia.entryId, entryId), eq(contentMedia.role, "FEATURED")));

  await db.transaction(async (tx) => {
    await tx.delete(contentMedia).where(and(eq(contentMedia.entryId, entryId), eq(contentMedia.role, "FEATURED")));
    await tx.insert(contentMedia).values({ entryId, url, alt, caption, role: "FEATURED", position: 0 });
  });

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "content",
    resourceId: entryId,
    action: "cover.set",
    before: previous.length ? { url: previous[0]!.url, alt: previous[0]!.alt } : null,
    after: { url, alt }
  });
}

/**
 * Add an image to the entry's gallery.
 *
 * Always a `GALLERY` row, and deliberately not able to take a `role`: the cover
 * is a separate action because it is a separate act with its own permission and
 * its own one-per-entry invariant. A second way in would be a second way to
 * break that invariant.
 */
export async function addContentMedia(
  entryId: string,
  input: { url: string; alt: string; caption?: string | null }
): Promise<void> {
  const entry = await findEntry(entryId);
  const acting = await assertPermission(mediaPermission(entry, "GALLERY"));
  const url = assertMediaUrl(input.url);
  const alt = assertMediaAlt(input.alt);
  const caption = input.caption?.trim() || null;

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(contentMedia)
    .where(eq(contentMedia.entryId, entryId));

  await db.insert(contentMedia).values({
    entryId,
    url,
    alt,
    caption,
    role: "GALLERY",
    position: Number(n)
  });

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "content",
    resourceId: entryId,
    action: "media.add",
    after: { url, alt }
  });
}

/** Remove one image. The media id is checked against the entry it was given. */
export async function removeContentMedia(entryId: string, mediaId: string): Promise<void> {
  const entry = await findEntry(entryId);
  const [row] = await db
    .select()
    .from(contentMedia)
    .where(and(eq(contentMedia.id, mediaId), eq(contentMedia.entryId, entryId)))
    .limit(1);
  if (!row) fail("That image is no longer on this entry.");

  const acting = await assertPermission(mediaPermission(entry, row.role));
  await db.delete(contentMedia).where(eq(contentMedia.id, mediaId));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "content",
    resourceId: entryId,
    action: row.role === "FEATURED" ? "cover.clear" : "media.remove",
    before: { url: row.url, alt: row.alt, role: row.role }
  });
}


export async function listContent(options: {
  status?: ContentStatus;
  kind?: ContentKind;
  search?: string;
} = {}) {
  const clauses = [];
  if (options.status) clauses.push(eq(contentEntries.status, options.status));
  if (options.kind) clauses.push(eq(contentEntries.kind, options.kind));
  if (options.search) {
    clauses.push(sql`(${contentEntries.title} like ${`%${options.search}%`} or ${contentEntries.summary} like ${`%${options.search}%`})`);
  }
  const where = clauses.length ? and(...clauses) : undefined;

  const rows = await db
    .select()
    .from(contentEntries)
    .where(where)
    .orderBy(desc(contentEntries.updatedAt));

  const media = rows.length ? await db.select({ entryId: contentMedia.entryId, url: contentMedia.url, alt: contentMedia.alt })
    .from(contentMedia)
    .where(and(inArray(contentMedia.entryId, rows.map((row) => row.id)), eq(contentMedia.role, "FEATURED"))) : [];
  const coverByEntry = new Map(media.map((item) => [item.entryId, item]));

  const counts = await db
    .select({ status: contentEntries.status, n: sql<number>`count(*)` })
    .from(contentEntries)
    .groupBy(contentEntries.status);

  return {
    rows: rows.map((row) => ({ ...row, cover: coverByEntry.get(row.id) ?? null })),
    counts: new Map(counts.map((c) => [c.status as ContentStatus, Number(c.n)]))
  };
}
