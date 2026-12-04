import "server-only";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  artisanProfiles,
  bracelets,
  communities,
  contentEntries,
  designs,
  featuredSlots,
  users
} from "@/db/schema";
import { assertPermission } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { CONTENT_LIVE } from "@/lib/queries/content";
import type { DbSlot } from "@/lib/featured-slots";

/**
 * What the platform promotes, and in what order.
 *
 * `featured_slots` is a curation table, and curation is different from the other
 * resources in one way that shapes this whole module: a slot is a pointer at
 * something that has a life of its own. The story it promotes can be archived,
 * the piece it promotes can sell, the community it promotes can be marked as
 * future. Nothing about that is an error here — it is the ordinary consequence of
 * curating something that moves.
 *
 * So the rule is applied at two different moments, deliberately:
 *
 *  - **When the slot is set**, the thing has to exist and has to be promotable —
 *    a published story, a piece still in stock, an active community. Catching it
 *    here means the error lands on the form the administrator is looking at.
 *
 *  - **When the slot is read**, the thing has to still be promotable *now*. A
 *    piece promoted on Monday and bought on Tuesday stops being promoted on
 *    Wednesday without anybody having to remember. `getFeaturedStories` in
 *    `src/lib/queries/featured.ts` does that filtering on the public side, and
 *    this module mirrors it so the console does not claim a slot is live when the
 *    site is not showing it.
 *
 * `entityId` has no foreign key — five kinds point at five tables — so the
 * reference is checked here, at write time, and a slot whose target has since
 * been deleted is reported as missing rather than quietly skipped. An
 * administrator looking at a curation list should be able to see a broken entry
 * and clear it; a list that silently omits it looks tidy and is wrong.
 */

export class FeaturedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FeaturedError";
  }
}

function fail(message: string): never {
  throw new FeaturedError(message);
}

export type FeaturedSlotKey =
  | "STORY"
  | "PRODUCT"
  | "ARTISAN"
  | "COMMUNITY"
  | "COLLECTION"
  | "NEWLY_ADDED";

type SlotDefinition = {
  key: FeaturedSlotKey;
  label: string;
  article: string;
  blurb: string;
  public: string;
  /** Overrides the default "Promote a <label>" wording of the picker. */
  promoteLabel?: string;
  /** Overrides MAX_PER_SLOT for this kind. */
  max?: number;
};

export const FEATURED_SLOTS: readonly SlotDefinition[] = [
  {
    key: "NEWLY_ADDED",
    label: "Newly Added",
    article: "a",
    blurb:
      "Pieces shown in the Newly Added row at the top of the homepage on phones and tablets. Pick the pieces, put them in order, hide one for a while, or remove it. A sold piece drops out of the row by itself.",
    public: "/",
    promoteLabel: "Add a piece to Newly Added",
    max: 12
  },
  {
    key: "STORY",
    label: "Story",
    article: "a",
    blurb: "An entry from the journal, promoted at the top of the journal and the homepage.",
    public: "/journal"
  },
  {
    key: "PRODUCT",
    label: "Piece",
    article: "a",
    blurb: "One specific bracelet, promoted by its code. A sold piece stops being promoted.",
    public: "/shop"
  },
  {
    key: "ARTISAN",
    label: "Artisan",
    article: "an",
    blurb: "A maker, promoted with their community.",
    public: "/artisans"
  },
  {
    key: "COMMUNITY",
    label: "Community",
    article: "a",
    blurb: "A place, promoted by name.",
    public: "/communities"
  },
  {
    key: "COLLECTION",
    label: "Collection",
    article: "a",
    blurb: "A collection name, such as the Heritage Collection. A label on the pieces, not a record of its own.",
    public: "/shop"
  }
];

export const isFeaturedSlot = (v: string): v is FeaturedSlotKey =>
  FEATURED_SLOTS.some((s) => s.key === v);

/**
 * How many slots one kind may hold.
 *
 * An editorial limit, not a technical one: a curated list that has grown to
 * forty entries is not a curation, and the public read takes a handful. Set high
 * enough that nobody hits it by accident.
 */
export const MAX_PER_SLOT = 6;

/** The limit for one kind: its own `max`, else the shared default. */
export const maxForSlot = (key: FeaturedSlotKey): number =>
  FEATURED_SLOTS.find((s) => s.key === key)?.max ?? MAX_PER_SLOT;

// ---------------------------------------------------------------------------
// Resolution
// ---------------------------------------------------------------------------

/** A slot resolved to the thing it points at. */
export type ResolvedSlot = {
  id: string;
  slot: FeaturedSlotKey;
  entityId: string;
  note: string | null;
  position: number;
  active: boolean;
  /** The administrator who last set the slot, by name. Null if that account is gone. */
  setByName: string | null;
  createdAt: Date;
  /** Null when the target no longer exists. */
  label: string | null;
  sublabel: string | null;
  href: string | null;
  /** False when the target exists but is no longer promotable — sold, archived. */
  promotable: boolean;
  /** Why it is not promotable, in words a person can act on. */
  blockedReason: string | null;
  /** True when the row points at something that is not there any more. */
  missing: boolean;
};

/**
 * Promotable rows of one kind, newest first — the options in the picker.
 *
 * Only things that could be promoted *now* are offered. Offering an archived
 * story in a list of things to promote, and then refusing the choice, is worse
 * than not offering it: it implies the refusal was a mistake rather than the
 * rule.
 */
export async function listFeaturedCandidates(slot: FeaturedSlotKey) {
  if (slot === "STORY") {
    // The same predicate the public read uses, so the picker only ever offers
    // stories that could actually be promoted. Offering a story that is
    // published for next month and then refusing it on submit is the console
    // asking the curator to do work it already knew would fail.
    return db
      .select({ id: contentEntries.id, label: contentEntries.title, sublabel: contentEntries.kind })
      .from(contentEntries)
      .where(CONTENT_LIVE)
      .orderBy(desc(contentEntries.publishedAt), desc(contentEntries.createdAt));
  }

  if (slot === "PRODUCT" || slot === "NEWLY_ADDED") {
    return db
      .select({
        id: bracelets.id,
        label: bracelets.code,
        sublabel: designs.name
      })
      .from(bracelets)
      .innerJoin(designs, eq(bracelets.designId, designs.id))
      .where(eq(bracelets.status, "IN_STOCK"))
      .orderBy(asc(bracelets.code));
  }

  if (slot === "ARTISAN") {
    return db
      .select({
        id: artisanProfiles.id,
        label: artisanProfiles.name,
        sublabel: artisanProfiles.specialization
      })
      .from(artisanProfiles)
      .innerJoin(communities, eq(artisanProfiles.communityId, communities.id))
      .where(eq(communities.status, "ACTIVE"))
      .orderBy(asc(artisanProfiles.name));
  }

  if (slot === "COMMUNITY") {
    return db
      .select({ id: communities.id, label: communities.name, sublabel: communities.county })
      .from(communities)
      .where(eq(communities.status, "ACTIVE"))
      .orderBy(asc(communities.name));
  }

  // A collection is a name on the pieces rather than a row, so the candidates are
  // the distinct names actually in use, with how many unsold pieces carry each.
  //
  // The count is selected as a number and turned into text here rather than
  // aliased in SQL: an alias like `count(...) in stock` is not an alias to
  // SQLite at all, it reads as the `IN` operator applied to a table called
  // `stock`.
  const rows = await db
    .select({
      id: bracelets.collection,
      label: bracelets.collection,
      inStock: sql<number>`sum(case when ${bracelets.status} = 'IN_STOCK' then 1 else 0 end)`
    })
    .from(bracelets)
    .groupBy(bracelets.collection)
    .orderBy(asc(bracelets.collection));

  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    sublabel: `${Number(row.inStock)} in stock`
  }));
}

/**
 * Where each kind's row lives publicly.
 *
 * Built per branch rather than from the entity id, because none of these public
 * addresses is the id: a story and a community are addressed by slug, a piece by
 * its code, a collection by a query parameter, and an artisan is not addressed at
 * all — there is no `/artisans` page, so an artisan is promoted to the community
 * page that documents them. A link assembled from the id would 404 on three of
 * the five kinds, which is the failure this function exists to make impossible.
 */
function hrefFor(
  slot: FeaturedSlotKey,
  row: { slug?: string | null; code?: string | null; collection?: string | null }
): string {
  if (slot === "STORY") return `/journal/${row.slug ?? ""}`;
  if (slot === "PRODUCT" || slot === "NEWLY_ADDED") return `/shop/${row.code ?? ""}`;
  if (slot === "ARTISAN" || slot === "COMMUNITY") return `/communities/${row.slug ?? ""}`;
  return `/shop?collection=${encodeURIComponent(row.collection ?? "")}`;
}

/**
 * Look up the rows a set of slots points at, in one query per kind.
 *
 * Five `IN` queries rather than one per slot, because a curation list is read on
 * every render of the screen and the count of slots is small but unbounded by
 * anything but the editorial limit above.
 */
async function resolveEntities(
  slot: FeaturedSlotKey,
  entityIds: string[]
): Promise<Map<string, { label: string; sublabel: string | null; href: string; promotable: boolean; blockedReason: string | null }>> {
  const out = new Map<
    string,
    { label: string; sublabel: string | null; href: string; promotable: boolean; blockedReason: string | null }
  >();
  if (entityIds.length === 0) return out;

  if (slot === "STORY") {
    const rows = await db
      .select({
        id: contentEntries.id,
        label: contentEntries.title,
        sublabel: contentEntries.kind,
        slug: contentEntries.slug,
        status: contentEntries.status,
        publishedAt: contentEntries.publishedAt
      })
      .from(contentEntries)
      .where(inArray(contentEntries.id, entityIds));

    for (const row of rows) {
      const live = row.status === "PUBLISHED";
      const scheduled = row.publishedAt !== null && row.publishedAt > new Date();
      out.set(row.id, {
        label: row.label,
        sublabel: live ? row.sublabel : row.status.toLowerCase().replace(/_/g, " "),
        href: hrefFor("STORY", row),
        promotable: live && !scheduled,
        blockedReason: !live
          ? "Not published — this slot is showing nothing on the site."
          : scheduled
            ? "Scheduled for a future date, so it is not on the site yet."
            : null
      });
    }
    return out;
  }

  if (slot === "PRODUCT" || slot === "NEWLY_ADDED") {
    const rows = await db
      .select({
        id: bracelets.id,
        code: bracelets.code,
        label: bracelets.code,
        sublabel: designs.name,
        status: bracelets.status
      })
      .from(bracelets)
      .innerJoin(designs, eq(bracelets.designId, designs.id))
      .where(inArray(bracelets.id, entityIds));

    for (const row of rows) {
      const inStock = row.status === "IN_STOCK";
      out.set(row.id, {
        label: row.label,
        sublabel: row.sublabel,
        href: hrefFor(slot, row),
        promotable: inStock,
        blockedReason: inStock
          ? null
          : `${row.status.toLowerCase()} — a piece that is no longer in stock cannot be promoted.`
      });
    }
    return out;
  }

  if (slot === "ARTISAN") {
    // An artisan has no page of their own; the community page is where they are
    // documented, so that is what a promoted artisan points at.
    const rows = await db
      .select({
        id: artisanProfiles.id,
        label: artisanProfiles.name,
        sublabel: artisanProfiles.specialization,
        communityName: communities.name,
        slug: communities.slug,
        status: communities.status
      })
      .from(artisanProfiles)
      .innerJoin(communities, eq(artisanProfiles.communityId, communities.id))
      .where(inArray(artisanProfiles.id, entityIds));

    for (const row of rows) {
      // An artisan is promoted through their community, so a maker from a
      // future community cannot be promoted either: the promotion would point
      // at a page the site does not announce yet.
      const active = row.status === "ACTIVE";
      out.set(row.id, {
        label: row.label,
        sublabel: `${row.sublabel} · ${row.communityName}`,
        href: hrefFor("ARTISAN", row),
        promotable: active,
        blockedReason: active
          ? null
          : "Their community is marked as a future community, so they are not shown publicly yet."
      });
    }
    return out;
  }

  if (slot === "COMMUNITY") {
    const rows = await db
      .select({
        id: communities.id,
        label: communities.name,
        sublabel: communities.county,
        slug: communities.slug,
        status: communities.status
      })
      .from(communities)
      .where(inArray(communities.id, entityIds));

    for (const row of rows) {
      const active = row.status === "ACTIVE";
      out.set(row.id, {
        label: row.label,
        sublabel: row.sublabel,
        href: hrefFor("COMMUNITY", row),
        promotable: active,
        blockedReason: active
          ? null
          : "Marked as a future community, so it is not shown as a partner yet."
      });
    }
    return out;
  }

  // COLLECTION: the id is the name, so this is a distinct-names query.
  const rows = await db
    .select({
      id: bracelets.collection,
      collection: bracelets.collection,
      label: bracelets.collection,
      inStock: sql<number>`sum(case when ${bracelets.status} = 'IN_STOCK' then 1 else 0 end)`
    })
    .from(bracelets)
    .where(inArray(bracelets.collection, entityIds))
    .groupBy(bracelets.collection);

  for (const row of rows) {
    const inStock = Number(row.inStock);
    out.set(row.id, {
      label: row.label,
      sublabel: `${inStock} in stock`,
      href: hrefFor("COLLECTION", row),
      promotable: inStock > 0,
      blockedReason: inStock > 0 ? null : "Every piece in this collection has sold."
    });
  }
  return out;
}

/**
 * The whole curation table, resolved, grouped by kind and in position order.
 *
 * Every kind is always returned, including the empty ones, so the screen can
 * offer an empty slot rather than omitting the section and leaving an
 * administrator to wonder whether the feature exists.
 */
export async function listFeaturedSlots(): Promise<ResolvedSlot[]> {
  const rows = await db
    .select({
      id: featuredSlots.id,
      slot: featuredSlots.slot,
      entityId: featuredSlots.entityId,
      note: featuredSlots.note,
      position: featuredSlots.position,
      active: featuredSlots.active,
      setByName: users.name,
      createdAt: featuredSlots.createdAt
    })
    .from(featuredSlots)
    .leftJoin(users, eq(featuredSlots.setBy, users.id))
    .orderBy(asc(featuredSlots.slot), asc(featuredSlots.position), asc(featuredSlots.createdAt));

  const bySlot = new Map<FeaturedSlotKey, typeof rows>();
  for (const row of rows) {
    const key = row.slot as FeaturedSlotKey;
    const list = bySlot.get(key) ?? [];
    list.push(row);
    bySlot.set(key, list);
  }

  const resolved: ResolvedSlot[] = [];
  for (const kind of FEATURED_SLOTS) {
    const group = bySlot.get(kind.key) ?? [];
    const found = await resolveEntities(
      kind.key,
      group.map((g) => g.entityId)
    );

    for (const row of group) {
      const hit = found.get(row.entityId);
      resolved.push({
        id: row.id,
        slot: kind.key,
        entityId: row.entityId,
        note: row.note,
        position: row.position,
        active: row.active,
        setByName: row.setByName,
        createdAt: row.createdAt,
        label: hit?.label ?? null,
        sublabel: hit?.sublabel ?? null,
        href: hit?.href ?? null,
        promotable: hit?.promotable ?? false,
        // Not `hit?.blockedReason ?? <dangling message>`: a healthy promotion
        // also has a null blockedReason, and `??` would greet every working
        // slot on the screen with a warning about a missing record.
        blockedReason: hit ? hit.blockedReason : "The thing this slot pointed at is no longer there.",
        missing: !hit
      });
    }
  }
  return resolved;
}

/** How many slots each kind holds, and how many of those are actually showing. */
export async function getFeaturedCounts(): Promise<
  Record<FeaturedSlotKey, { total: number; live: number }>
> {
  const slots = await listFeaturedSlots();
  const counts = {} as Record<FeaturedSlotKey, { total: number; live: number }>;
  for (const kind of FEATURED_SLOTS) counts[kind.key] = { total: 0, live: 0 };
  for (const slot of slots) {
    counts[slot.slot].total += 1;
    if (slot.active && slot.promotable) counts[slot.slot].live += 1;
  }
  return counts;
}

// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------

async function assertPromotable(slot: FeaturedSlotKey, entityId: string): Promise<void> {
  const found = await resolveEntities(slot, [entityId]);
  const hit = found.get(entityId);
  if (!hit) fail("That is no longer available to promote.");
  if (!hit.promotable) fail(hit.blockedReason ?? "That cannot be promoted.");
}

function snapshot(s: ResolvedSlot) {
  return {
    slot: s.slot,
    entityId: s.entityId,
    label: s.label,
    note: s.note,
    position: s.position,
    active: s.active
  };
}

async function findSlot(id: string): Promise<ResolvedSlot> {
  const all = await listFeaturedSlots();
  const found = all.find((s) => s.id === id);
  if (!found) fail("That slot no longer exists.");
  return found;
}

/**
 * Promote something.
 *
 * Re-promoting something that is already in the same kind moves it rather than
 * duplicating it: two slots pointing at the same story is a duplicate row in a
 * curation list, and it would show the same thing twice on the public side.
 */
export async function setFeatured(input: {
  slot: FeaturedSlotKey;
  entityId: string;
  note?: string | null;
}): Promise<{ id: string }> {
  const acting = await assertPermission("featured.manage");
  const entityId = input.entityId.trim();
  if (!entityId) fail("Choose something to promote.");
  await assertPromotable(input.slot, entityId);

  const note = input.note?.trim() || null;
  const all = await listFeaturedSlots();

  const existing = all.find((s) => s.slot === input.slot && s.entityId === entityId);
  if (existing) {
    await db
      .update(featuredSlots)
      .set({ note, active: true, updatedAt: new Date() })
      .where(eq(featuredSlots.id, existing.id));

    await recordChange({
      actor: { id: acting.user.id, name: acting.user.name },
      resource: "featured",
      resourceId: existing.id,
      action: "promote",
      before: snapshot(existing),
      after: { ...snapshot(existing), note, active: true }
    });
    return { id: existing.id };
  }

  const sameKind = all.filter((s) => s.slot === input.slot);
  const limit = maxForSlot(input.slot);
  if (sameKind.length >= limit) {
    const name = FEATURED_SLOTS.find((s) => s.key === input.slot)?.label ?? input.slot;
    fail(`${name} can hold at most ${limit} things. Take one off the list first.`);
  }

  const [created] = await db
    .insert(featuredSlots)
    .values({
      slot: input.slot as DbSlot,
      entityId,
      note,
      // New promotions go on the end, live. Re-ordering is a separate, deliberate
      // act — a curation is not reshuffled by whoever added to it this morning.
      position: sameKind.length,
      active: true,
      setBy: acting.user.id
    })
    .returning({ id: featuredSlots.id });

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "featured",
    resourceId: created.id,
    action: "promote",
    after: { slot: input.slot, entityId, label: null, note, position: sameKind.length, active: true }
  });

  return created;
}

/** Switch a slot off without losing the curation, and back on again. */
export async function setFeaturedActive(id: string, active: boolean): Promise<void> {
  const acting = await assertPermission("featured.manage");
  const before = await findSlot(id);
  if (before.active === active) return;

  await db
    .update(featuredSlots)
    .set({ active, updatedAt: new Date() })
    .where(eq(featuredSlots.id, id));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "featured",
    resourceId: id,
    action: active ? "show" : "hide",
    before: { active: before.active },
    after: { active }
  });
}

/** The editorial note beside a promoted item. */
export async function setFeaturedNote(id: string, note: string): Promise<void> {
  const acting = await assertPermission("featured.manage");
  const before = await findSlot(id);
  const clean = note.trim() || null;
  if (before.note === clean) return;

  await db
    .update(featuredSlots)
    .set({ note: clean, updatedAt: new Date() })
    .where(eq(featuredSlots.id, id));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "featured",
    resourceId: id,
    action: "note.set",
    before: { note: before.note },
    after: { note: clean }
  });
}

/**
 * Move a slot one place up or down within its own kind.
 *
 * Positions are renormalised to 0..n-1 across the whole kind afterwards rather
 * than swapping two numbers: after a few removals a swap leaves gaps and ties,
 * and a curation with two slots both at position 3 has no defined order.
 */
export async function moveFeatured(id: string, direction: "up" | "down"): Promise<void> {
  const acting = await assertPermission("featured.manage");
  const all = await listFeaturedSlots();
  const moving = all.find((s) => s.id === id);
  if (!moving) fail("That slot no longer exists.");

  const group = all
    .filter((s) => s.slot === moving.slot)
    .sort((a, b) => a.position - b.position || a.createdAt.getTime() - b.createdAt.getTime());

  const index = group.findIndex((s) => s.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= group.length) return;

  const reordered = [...group];
  [reordered[index], reordered[target]] = [reordered[target]!, reordered[index]!];

  for (const [position, slot] of reordered.entries()) {
    if (slot.position === position) continue;
    await db
      .update(featuredSlots)
      .set({ position, updatedAt: new Date() })
      .where(eq(featuredSlots.id, slot.id));
  }

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "featured",
    resourceId: id,
    action: "reorder",
    before: { position: moving.position },
    after: { position: target, order: reordered.map((s) => s.label ?? s.entityId) }
  });
}

/** Clear a slot. The only way a curation list ever gets shorter. */
export async function removeFeatured(id: string): Promise<void> {
  const acting = await assertPermission("featured.manage");
  const before = await findSlot(id);

  await db.delete(featuredSlots).where(eq(featuredSlots.id, id));

  // Close the gap the removal leaves, so the next promotion is not added at a
  // position that is already taken by nothing.
  const all = await listFeaturedSlots();
  const group = all
    .filter((s) => s.slot === before.slot)
    .sort((a, b) => a.position - b.position);
  for (const [position, slot] of group.entries()) {
    if (slot.position === position) continue;
    await db
      .update(featuredSlots)
      .set({ position })
      .where(eq(featuredSlots.id, slot.id));
  }

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "featured",
    resourceId: id,
    action: "remove",
    before: snapshot(before)
  });
}
