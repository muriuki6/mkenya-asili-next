import "server-only";

import { and, asc, desc, eq, like, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { communities, communityMembers } from "@/db/schema";
import { assertPermission } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { MEMBER_ROLES, memberSchema } from "@/lib/validation";
import type { z } from "zod";

/**
 * The people within a community.
 *
 * A member is a real-world relationship, not an account, which is why this is a
 * separate table: most members will never register, and a community's record of
 * who it works with should not depend on whether somebody bought a bracelet.
 *
 * Three rules are enforced here rather than left to the screen, because each one
 * is a claim about a person that a mis-click would otherwise be able to make:
 *
 *  1. **A new member never starts with consent.** `createMember` writes
 *     `consentGiven: false` unconditionally and does not read it from the input.
 *     Consent is recorded afterwards by `setMemberConsent`, as its own act with
 *     its own audit entry. A form that created a person and ticked their consent
 *     in a single submit would make the record unverifiable — there would be no
 *     point at which anybody decided it.
 *
 *  2. **An edit cannot change consent.** `updateMember` never writes the column,
 *     for the same reason: consent is withdrawn as deliberately as it is given.
 *
 *  3. **Removing someone is an audited deletion of personal data.** The full
 *     "before" is written to the audit log, which is the only place it survives.
 *     Nothing public reads a member without consent — the one public read is in
 *     `src/lib/queries/community.ts`, where the consent filter is part of the
 *     query rather than a decision left to the page — so a withdrawn consent
 *     means the person simply stops being published, rather than their row
 *     vanishing from a page.
 *
 * The one duplication rule is within a community, not across the platform: the
 * same person recorded in two communities is two real memberships, but the same
 * email twice in one community is a record entered twice.
 */

export class MemberError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemberError";
  }
}

function fail(message: string): never {
  throw new MemberError(message);
}

export type MemberRole = (typeof MEMBER_ROLES)[number];

export const MEMBER_ROLE_LABELS: { key: MemberRole; label: string; blurb: string }[] = [
  { key: "MEMBER", label: "Member", blurb: "A person the community works with." },
  { key: "LEADER", label: "Leader", blurb: "Holds a role within the community." },
  { key: "MODERATOR", label: "Moderator", blurb: "Speaks for the community on the platform." }
];

export const isMemberRole = (v: string): v is MemberRole =>
  MEMBER_ROLES.some((r) => r === v);

const PAGE_SIZE = 20;

type MemberInput = z.infer<typeof memberSchema>;

/** What goes to the audit log. The email is kept: it is the record of who. */
function snapshot(m: typeof communityMembers.$inferSelect) {
  return {
    name: m.name,
    email: m.email,
    role: m.role,
    consentGiven: m.consentGiven,
    communityId: m.communityId,
    joinedAt: m.joinedAt
  };
}

async function findMember(id: string) {
  const [row] = await db
    .select()
    .from(communityMembers)
    .where(eq(communityMembers.id, id))
    .limit(1);
  if (!row) fail("That member no longer exists.");
  return row;
}

async function assertEmailFree(
  communityId: string,
  email: string,
  exceptMemberId?: string
): Promise<void> {
  const [clash] = await db
    .select({ id: communityMembers.id, name: communityMembers.name })
    .from(communityMembers)
    .where(and(eq(communityMembers.communityId, communityId), eq(communityMembers.email, email)))
    .limit(1);

  if (clash && clash.id !== exceptMemberId) {
    fail("That email is already recorded in this community. Find the existing record instead of adding a second one.");
  }
}

/** The checks shared by create and edit. Consent is deliberately not among them. */
function parse(input: MemberInput) {
  const parsed = memberSchema.safeParse(input);
  if (!parsed.success) {
    fail(parsed.error.issues[0]?.message ?? "Check the details and try again.");
  }
  const { communityId, name, email, role, bio } = parsed.data;
  return {
    communityId,
    name,
    email,
    role,
    bio: bio?.trim() ? bio.trim() : null
  };
}

// ---------------------------------------------------------------------------
// Reading
// ---------------------------------------------------------------------------

export type MemberRow = {
  id: string;
  name: string;
  email: string;
  role: MemberRole;
  consentGiven: boolean;
  bio: string | null;
  joinedAt: Date | null;
  userId: string | null;
  communityId: string;
  communityName: string;
  communitySlug: string;
};

/**
 * Every member, newest filter first, with counts that ignore the filters.
 *
 * The counts come from their own `GROUP BY` rather than from the rows on this
 * page, so that narrowing the list does not change the numbers beside it — the
 * same rule the content list follows. A "12 members" label that reads 4 while
 * filtered to 4 is worse than no label.
 *
 * There are two different totals here and conflating them breaks something:
 *
 *  - `counts.total` is how many members the community has, for the badge beside
 *    the "All" filter. It must ignore the consent filter, or "All" and
 *    "Consented" would be the same number.
 *  - `filteredTotal` is how many rows this filter matched, for the page count.
 *    It must respect every filter, or the pagination invents empty pages.
 */
export async function listMembers(options: {
  communityId?: string;
  consent?: "given" | "withheld";
  search?: string;
  page: number;
}) {
  const page = Math.min(10_000, Math.max(1, Math.floor(options.page) || 1));

  const filters = [];
  if (options.communityId) filters.push(eq(communityMembers.communityId, options.communityId));
  if (options.consent === "given") filters.push(eq(communityMembers.consentGiven, true));
  if (options.consent === "withheld") filters.push(eq(communityMembers.consentGiven, false));
  if (options.search) {
    const q = `%${options.search}%`;
    filters.push(or(like(communityMembers.name, q), like(communityMembers.email, q))!);
  }
  const where = filters.length ? and(...filters) : undefined;

  // The scope the badges count within: one community, or the whole network,
  // but never narrowed by consent or by the search box.
  const scope = options.communityId
    ? eq(communityMembers.communityId, options.communityId)
    : undefined;

  const rows = await db
    .select({
      id: communityMembers.id,
      name: communityMembers.name,
      email: communityMembers.email,
      role: communityMembers.role,
      consentGiven: communityMembers.consentGiven,
      bio: communityMembers.bio,
      joinedAt: communityMembers.joinedAt,
      userId: communityMembers.userId,
      communityId: communityMembers.communityId,
      communityName: communities.name,
      communitySlug: communities.slug
    })
    .from(communityMembers)
    .innerJoin(communities, eq(communityMembers.communityId, communities.id))
    .where(where)
    .orderBy(asc(communities.name), asc(communityMembers.name))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const [totalRow, givenRow, withheldRow, linkedRow, filteredRow] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(communityMembers).where(scope),
    db
      .select({ n: sql<number>`count(*)` })
      .from(communityMembers)
      .where(scope ? and(scope, eq(communityMembers.consentGiven, true)) : eq(communityMembers.consentGiven, true)),
    db
      .select({ n: sql<number>`count(*)` })
      .from(communityMembers)
      .where(scope ? and(scope, eq(communityMembers.consentGiven, false)) : eq(communityMembers.consentGiven, false)),
    db
      .select({ n: sql<number>`count(${communityMembers.userId})` })
      .from(communityMembers)
      .where(scope ? and(scope, sql`${communityMembers.userId} is not null`) : sql`${communityMembers.userId} is not null`),
    db.select({ n: sql<number>`count(*)` }).from(communityMembers).where(where)
  ]);

  const filteredTotal = Number(filteredRow[0]?.n ?? 0);

  return {
    rows,
    counts: {
      total: Number(totalRow[0]?.n ?? 0),
      given: Number(givenRow[0]?.n ?? 0),
      withheld: Number(withheldRow[0]?.n ?? 0),
      linked: Number(linkedRow[0]?.n ?? 0)
    },
    page,
    filteredTotal,
    totalPages: Math.max(1, Math.ceil(filteredTotal / PAGE_SIZE))
  };
}

/** One member with its community. */
export async function getMember(id: string): Promise<MemberRow | null> {
  const [row] = await db
    .select({
      id: communityMembers.id,
      name: communityMembers.name,
      email: communityMembers.email,
      role: communityMembers.role,
      consentGiven: communityMembers.consentGiven,
      bio: communityMembers.bio,
      joinedAt: communityMembers.joinedAt,
      userId: communityMembers.userId,
      communityId: communityMembers.communityId,
      communityName: communities.name,
      communitySlug: communities.slug
    })
    .from(communityMembers)
    .innerJoin(communities, eq(communityMembers.communityId, communities.id))
    .where(eq(communityMembers.id, id))
    .limit(1);

  return row ?? null;
}

/** Members per community, for the community cards and the empty-state hints. */
export async function getMemberCountsByCommunity(): Promise<Map<string, number>> {
  const rows = await db
    .select({
      communityId: communityMembers.communityId,
      n: sql<number>`count(*)`
    })
    .from(communityMembers)
    .groupBy(communityMembers.communityId);

  return new Map(rows.map((r) => [r.communityId, Number(r.n)]));
}

// ---------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------

export async function createMember(input: MemberInput): Promise<{ id: string }> {
  const acting = await assertPermission("members.manage");
  const clean = parse(input);
  await assertEmailFree(clean.communityId, clean.email);

  const [created] = await db
    .insert(communityMembers)
    .values({
      communityId: clean.communityId,
      name: clean.name,
      email: clean.email,
      role: clean.role,
      bio: clean.bio,
      joinedAt: new Date(),
      // Not `clean.consentGiven` — there is no such field, and the two actions
      // that move this column are the only things that write it. See the note at
      // the top of this file.
      consentGiven: false
    })
    .returning({ id: communityMembers.id });

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "member",
    resourceId: created.id,
    action: "create",
    after: { ...clean, consentGiven: false }
  });

  return created;
}

export async function updateMember(id: string, input: MemberInput): Promise<void> {
  const acting = await assertPermission("members.manage");
  const before = await findMember(id);
  const clean = parse(input);

  // Moving somebody between communities would leave the old community holding a
  // record of a person who is no longer in it, and the counts on both community
  // cards would be wrong. It is refused rather than performed, because "this is
  // the wrong community" is a real answer and there is no second step that fixes
  // it — the membership in the old place has to be removed on purpose.
  if (clean.communityId !== before.communityId) {
    fail("A member belongs to one community. Remove the record from the old community and add them to the new one.");
  }
  await assertEmailFree(clean.communityId, clean.email, id);

  const [after] = await db
    .update(communityMembers)
    .set({ name: clean.name, email: clean.email, role: clean.role, bio: clean.bio })
    .where(eq(communityMembers.id, id))
    .returning();

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "member",
    resourceId: id,
    action: "update",
    before: snapshot(before),
    after: snapshot(after)
  });
}

/**
 * Record or withdraw consent to being named publicly.
 *
 * The only function in this module that writes `consentGiven`, in both
 * directions. It takes the decision as a boolean rather than reading a checkbox,
 * so the audit entry says which way it went without depending on the state of
 * the form that submitted it.
 */
export async function setMemberConsent(id: string, given: boolean): Promise<void> {
  const acting = await assertPermission("members.manage");
  const before = await findMember(id);
  if (before.consentGiven === given) return;

  const [after] = await db
    .update(communityMembers)
    .set({ consentGiven: given })
    .where(eq(communityMembers.id, id))
    .returning();

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "member",
    resourceId: id,
    action: given ? "consent.grant" : "consent.withdraw",
    before: { consentGiven: before.consentGiven },
    after: { consentGiven: after.consentGiven }
  });
}

/** Promote, demote, or step down. Audited as its own verb, not a generic edit. */
export async function setMemberRole(id: string, role: MemberRole): Promise<void> {
  const acting = await assertPermission("members.manage");
  const before = await findMember(id);
  if (before.role === role) return;

  const [after] = await db
    .update(communityMembers)
    .set({ role })
    .where(eq(communityMembers.id, id))
    .returning();

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "member",
    resourceId: id,
    action: "role.set",
    before: { role: before.role },
    after: { role: after.role }
  });
}

/**
 * Delete the record.
 *
 * Audited with the full "before", because this is the one write in the module
 * that removes a person's details rather than changing them. The audit log is
 * append-only and the only place the row survives.
 */
export async function removeMember(id: string): Promise<void> {
  const acting = await assertPermission("members.manage");
  const before = await findMember(id);

  await db.delete(communityMembers).where(eq(communityMembers.id, id));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "member",
    resourceId: id,
    action: "delete",
    before: { ...snapshot(before), bio: before.bio }
  });
}
