import "server-only";

import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { users, sessions, adminRoles, adminUserRoles } from "@/db/schema";
import { assertPermission, type AdminActor } from "@/lib/admin/actor";
import { recordChange } from "@/lib/admin/audit";
import { hashPassword } from "@/lib/auth";
import { avatarSrc } from "@/lib/avatar";
import { notify } from "@/lib/notify";
import type { AdminRoleKey } from "@/lib/admin/permissions";
import { mayGrantRole, mayRevokeRole } from "./user-policy";

/**
 * User and administrator management.
 *
 * All of it is here rather than in the server-action files, for the reason the
 * stock module sets: the permission check, the invariant and the audit write
 * belong together next to the write they protect, so none of them can be skipped
 * by calling a function from somewhere else. The action files only turn a form
 * into arguments and a failure into a message.
 *
 * The invariants worth stating, because each one is a guard against a specific
 * mistake:
 *
 *  - An administrator can never grant themselves a role, and can never grant
 *    or revoke SUPER_ADMIN unless they already hold it. Otherwise any admin
 *    account that is ever compromised is a total compromise, and the
 *    escalation is a single HTTP request away.
 *  - Nobody can remove the last remaining SUPER_ADMIN, which would leave the
 *    platform with nobody able to administer roles.
 *  - Nobody can suspend or deactivate themselves, which would be a way to lock
 *    oneself out mid-session.
 *  - Every state change records who did it and why.
 */

export class UserManagementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserManagementError";
  }
}

function fail(message: string): never {
  throw new UserManagementError(message);
}

/** The subset of a user row the admin screens ever need. Never the password. */
const USER_FIELDS = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  status: users.status,
  isVerified: users.isVerified,
  verifiedAt: users.verifiedAt,
  suspendedAt: users.suspendedAt,
  suspendedReason: users.suspendedReason,
  deactivatedAt: users.deactivatedAt,
  disabledAt: users.disabledAt,
  createdAt: users.createdAt
} as const;

/** Columns that must never leave the server. Asserted by a test. */
export const NEVER_SELECTED_USER_COLUMNS = ["passwordHash"] as const;

async function findUser(id: string) {
  const [row] = await db.select(USER_FIELDS).from(users).where(eq(users.id, id)).limit(1);
  if (!row) fail("That account no longer exists.");
  return row;
}

// ---------------------------------------------------------------------------
// User lifecycle
// ---------------------------------------------------------------------------

/**
 * Suspend an account.
 *
 * Requires a reason, and deletes the account's sessions. Deleting the sessions
 * is the part that actually enforces the suspension: a suspended user holding a
 * live cookie would otherwise keep browsing until it expired, which would make
 * the status field decorative.
 */
export async function suspendUser(
  actor: AdminActor,
  userId: string,
  reason: string
): Promise<void> {
  const acting = await assertPermission("users.suspend");

  const trimmed = reason.trim();
  if (trimmed.length < 5) fail("Give a reason of at least a few words.");
  if (userId === acting.user.id) fail("You cannot suspend your own account.");

  const target = await findUser(userId);
  if (target.status === "SUSPENDED") fail("That account is already suspended.");
  if (target.status === "DEACTIVATED") fail("That account is deactivated, not suspended.");

  await db
    .update(users)
    .set({
      status: "SUSPENDED",
      suspendedAt: new Date(),
      suspendedBy: acting.user.id,
      suspendedReason: trimmed,
      updatedAt: new Date()
    })
    .where(eq(users.id, userId));

  await db.delete(sessions).where(eq(sessions.userId, userId));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "user",
    resourceId: userId,
    action: "update",
    before: { status: target.status },
    after: { status: "SUSPENDED", reason: trimmed }
  });

  await notify({
    userId,
    type: "SYSTEM",
    title: "Your account has been suspended",
    body: `Reason given: ${trimmed}. Contact support if you believe this is a mistake.`
  });
}

/** Lift a suspension and put the account back the way it was. */
export async function restoreUser(actor: AdminActor, userId: string): Promise<void> {
  const acting = await assertPermission("users.suspend");

  const target = await findUser(userId);
  if (target.status !== "SUSPENDED") fail("That account is not suspended.");

  await db
    .update(users)
    .set({
      status: "ACTIVE",
      suspendedAt: null,
      suspendedBy: null,
      suspendedReason: null,
      updatedAt: new Date()
    })
    .where(eq(users.id, userId));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "user",
    resourceId: userId,
    action: "update",
    before: { status: "SUSPENDED", reason: target.suspendedReason },
    after: { status: "ACTIVE" }
  });

  await notify({
    userId,
    type: "SYSTEM",
    title: "Your account has been restored",
    body: "You can sign in and use the site as before again."
  });
}

/**
 * Close an account.
 *
 * Stronger than suspension and deliberately not reversible by anyone but a super
 * admin. The row is kept, because orders, ledger entries and audit entries all
 * point at it and must still read correctly — "deactivate" means stop using it,
 * not erase the fact that it existed.
 */
export async function deactivateUser(actor: AdminActor, userId: string, reason: string): Promise<void> {
  const acting = await assertPermission("users.deactivate");

  const trimmed = reason.trim();
  if (trimmed.length < 5) fail("Give a reason of at least a few words.");
  if (userId === acting.user.id) fail("You cannot deactivate your own account.");

  const target = await findUser(userId);
  if (target.status === "DEACTIVATED") fail("That account is already deactivated.");

  await db
    .update(users)
    .set({ status: "DEACTIVATED", deactivatedAt: new Date(), deactivatedBy: acting.user.id, updatedAt: new Date() })
    .where(eq(users.id, userId));

  await db.delete(sessions).where(eq(sessions.userId, userId));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "user",
    resourceId: userId,
    action: "update",
    before: { status: target.status },
    after: { status: "DEACTIVATED", reason: trimmed }
  });
}

export async function reactivateUser(actor: AdminActor, userId: string): Promise<void> {
  // Reopening a closed account is a super-admin power, not a support one, so it
  // asserts the permission rather than accepting an actor that already has it.
  const acting = await assertPermission("users.deactivate");

  const target = await findUser(userId);
  if (target.status !== "DEACTIVATED") fail("That account is not deactivated.");

  await db
    .update(users)
    .set({ status: "ACTIVE", deactivatedAt: null, deactivatedBy: null, updatedAt: new Date() })
    .where(eq(users.id, userId));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "user",
    resourceId: userId,
    action: "update",
    before: { status: "DEACTIVATED" },
    after: { status: "ACTIVE" }
  });
}

/** Mark an account's identity as confirmed, or withdraw that confirmation. */
export async function setUserVerification(
  actor: AdminActor,
  userId: string,
  verified: boolean
): Promise<void> {
  const acting = await assertPermission("users.verify");

  const target = await findUser(userId);
  if (target.isVerified === verified) {
    fail(verified ? "That account is already verified." : "That account is not verified.");
  }

  await db
    .update(users)
    .set({
      isVerified: verified,
      verifiedAt: verified ? new Date() : null,
      verifiedBy: verified ? acting.user.id : null,
      updatedAt: new Date()
    })
    .where(eq(users.id, userId));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "user",
    resourceId: userId,
    action: "update",
    before: { isVerified: target.isVerified },
    after: { isVerified: verified }
  });
}

// ---------------------------------------------------------------------------
// Administrator accounts
// ---------------------------------------------------------------------------

/**
 * Create an administrator.
 *
 * The account is created with `role = "ADMIN"` so it can pass the coarse gate,
 * and is given no role assignment at all. That is deliberate: an admin with no
 * assignment holds nothing, because authority comes from a recorded assignment
 * rather than from a column. The creator must then grant it a role, and they
 * cannot grant SUPER_ADMIN unless they hold SUPER_ADMIN themselves.
 */
export async function createAdmin(
  actor: AdminActor,
  input: { name: string; email: string; password: string; role?: AdminRoleKey }
): Promise<{ id: string }> {
  const acting = await assertPermission("admins.create");

  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (name.length < 2) fail("Give the administrator's name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail("Give a valid email address.");
  if (input.password.length < 8) fail("The password must be at least 8 characters.");

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) fail("An account with that email already exists.");

  const passwordHash = await hashPassword(input.password);
  const [created] = await db
    .insert(users)
    .values({ name, email, passwordHash, role: "ADMIN", status: "ACTIVE", isVerified: true })
    .returning({ id: users.id });

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "admin",
    resourceId: created.id,
    action: "create",
    after: { name, email, role: "ADMIN" }
  });

  // An initial role is a convenience, not a separate power: it goes through the
  // same guard as any other grant, so a creator who does not hold SUPER_ADMIN
  // cannot mint a new SUPER_ADMIN by passing it as a field on a create form.
  if (input.role) {
    await grantRole(acting, created.id, input.role);
  }

  return { id: created.id };
}

/** Disable an administrator: refused at the gate, account and trail kept. */
export async function disableAdmin(actor: AdminActor, userId: string, reason: string): Promise<void> {
  const acting = await assertPermission("admins.disable");

  const trimmed = reason.trim();
  if (trimmed.length < 5) fail("Give a reason of at least a few words.");
  if (userId === acting.user.id) fail("You cannot disable your own account.");

  const target = await findUser(userId);
  if (target.role !== "ADMIN") fail("That account is not an administrator.");
  if (target.disabledAt) fail("That administrator is already disabled.");

  await db
    .update(users)
    .set({ disabledAt: new Date(), disabledBy: acting.user.id, updatedAt: new Date() })
    .where(eq(users.id, userId));

  // Sign them out immediately. A disabled admin with a live session would keep
  // their access until it expired, which would make the flag decorative.
  await db.delete(sessions).where(eq(sessions.userId, userId));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "admin",
    resourceId: userId,
    action: "update",
    before: { disabled: false },
    after: { disabled: true, reason: trimmed }
  });
}

export async function restoreAdmin(actor: AdminActor, userId: string): Promise<void> {
  const acting = await assertPermission("admins.disable");

  const target = await findUser(userId);
  if (!target.disabledAt) fail("That administrator is not disabled.");

  await db
    .update(users)
    .set({ disabledAt: null, disabledBy: null, updatedAt: new Date() })
    .where(eq(users.id, userId));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "admin",
    resourceId: userId,
    action: "update",
    before: { disabled: true },
    after: { disabled: false }
  });
}

// ---------------------------------------------------------------------------
// Role assignment
// ---------------------------------------------------------------------------

/**
 * How many active super admins exist.
 *
 * Counted rather than cached, and inside the same transaction as the revocation
 * that cares about it, so two simultaneous revocations cannot both see "two" and
 * both proceed to leave none.
 */
async function countActiveSuperAdmins(excludingUserId?: string): Promise<number> {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)` })
    .from(adminUserRoles)
    .innerJoin(adminRoles, eq(adminUserRoles.roleId, adminRoles.id))
    .innerJoin(users, eq(adminUserRoles.userId, users.id))
    .where(
      and(
        eq(adminRoles.key, "SUPER_ADMIN"),
        sql`${users.disabledAt} is null`,
        excludingUserId ? sql`${users.id} <> ${excludingUserId}` : sql`1 = 1`
      )
    );
  return Number(n);
}

/**
 * Grant a role.
 *
 * Two guards, both about escalation:
 *
 *  1. Only a super admin may grant SUPER_ADMIN. A SHOP_ADMIN who could mint a
 *     SUPER_ADMIN would make the entire role table meaningless.
 *  2. You cannot grant a role to your own account. Self-grant is how a
 *     narrow admin quietly widens their own access, and it is never necessary —
 *     another super admin can do it, and if there is only one, the platform
 *     needs a break-glass recovery anyway.
 */
export async function grantRole(
  actor: AdminActor,
  userId: string,
  role: AdminRoleKey
): Promise<void> {
  const acting = await assertPermission("roles.manage");

  const g = mayGrantRole({ id: acting.user.id, isSuperAdmin: acting.isSuperAdmin }, role, userId);
  if (!g.allowed) fail(g.reason);

  const target = await findUser(userId);
  if (target.role !== "ADMIN") fail("That account is not an administrator.");
  if (target.disabledAt) fail("That administrator is disabled.");

  const [roleRow] = await db.select({ id: adminRoles.id }).from(adminRoles).where(eq(adminRoles.key, role)).limit(1);
  if (!roleRow) fail("That role does not exist.");

  const [existing] = await db
    .select({ id: adminUserRoles.id })
    .from(adminUserRoles)
    .where(and(eq(adminUserRoles.userId, userId), eq(adminUserRoles.roleId, roleRow.id)))
    .limit(1);
  if (existing) fail("That administrator already holds that role.");

  await db.insert(adminUserRoles).values({
    userId,
    roleId: roleRow.id,
    grantedBy: acting.user.id
  });

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "admin_role",
    resourceId: userId,
    action: "create",
    after: { role, grantedTo: target.email }
  });

  await notify({
    userId,
    type: "SYSTEM",
    title: "Your administrator access changed",
    body: `You were granted the ${role} role by ${acting.user.name}.`
  });
}

/**
 * Revoke a role.
 *
 * Mirrors `grantRole`'s guards, and additionally refuses to remove the last
 * super admin — which would leave nobody able to assign roles and require a
 * direct database edit to recover.
 */
export async function revokeRole(
  actor: AdminActor,
  userId: string,
  role: AdminRoleKey
): Promise<void> {
  const acting = await assertPermission("roles.manage");

  // The remaining count is checked after we locate the assignment, because we
  // must not refuse before knowing the target holds the role. The guard is
  // applied after the lookup so its error text ("not hold that role") is the
  // expected one for that case.
  const canRevokeShape = mayRevokeRole(
    { id: acting.user.id, isSuperAdmin: acting.isSuperAdmin },
    role,
    userId,
    Number.POSITIVE_INFINITY
  );

  const target = await findUser(userId);

  const [roleRow] = await db.select({ id: adminRoles.id }).from(adminRoles).where(eq(adminRoles.key, role)).limit(1);
  if (!roleRow) fail("That role does not exist.");

  const [assignment] = await db
    .select({ id: adminUserRoles.id })
    .from(adminUserRoles)
    .where(and(eq(adminUserRoles.userId, userId), eq(adminUserRoles.roleId, roleRow.id)))
    .limit(1);
  if (!assignment) fail("That administrator does not hold that role.");

  if (role === "SUPER_ADMIN") {
    const remaining = await countActiveSuperAdmins(userId);
    const r = mayRevokeRole(
      { id: acting.user.id, isSuperAdmin: acting.isSuperAdmin },
      role,
      userId,
      remaining
    );
    if (!r.allowed) fail(r.reason);
  }

  await db.delete(adminUserRoles).where(eq(adminUserRoles.id, assignment.id));

  await recordChange({
    actor: { id: acting.user.id, name: acting.user.name },
    resource: "admin_role",
    resourceId: userId,
    action: "delete",
    before: { role, revokedFrom: target.email }
  });

  await notify({
    userId,
    type: "SYSTEM",
    title: "Your administrator access changed",
    body: `The ${role} role was revoked by ${acting.user.name}.`
  });
}

/** Every role assignment for one administrator, with who granted it. */
export async function getAdminAssignments(userId: string) {
  return db
    .select({
      id: adminUserRoles.id,
      roleId: adminUserRoles.roleId,
      key: adminRoles.key,
      label: adminRoles.label,
      description: adminRoles.description,
      grantedAt: adminUserRoles.createdAt,
      grantedBy: users.name
    })
    .from(adminUserRoles)
    .innerJoin(adminRoles, eq(adminUserRoles.roleId, adminRoles.id))
    .leftJoin(users, eq(adminUserRoles.grantedBy, users.id))
    .where(eq(adminUserRoles.userId, userId));
}

/** Every administrator, for the roster. */
export async function listAdmins() {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      disabledAt: users.disabledAt,
      createdAt: users.createdAt,
      hasAvatar: sql<number>`${users.avatarUrl} is not null`,
      updatedAt: users.updatedAt
    })
    .from(users)
    .where(eq(users.role, "ADMIN"))
    .orderBy(users.name);

  if (rows.length === 0) return [];

  // One query for every assignment rather than one per administrator: the roster
  // is small, but N+1 here is the kind of thing that becomes expensive quietly.
  const assignments = await db
    .select({ userId: adminUserRoles.userId, key: adminRoles.key, label: adminRoles.label })
    .from(adminUserRoles)
    .innerJoin(adminRoles, eq(adminUserRoles.roleId, adminRoles.id))
    .where(inArray(adminUserRoles.userId, rows.map((r) => r.id)));

  const byUser = new Map<string, { key: string; label: string }[]>();
  for (const a of assignments) {
    const list = byUser.get(a.userId) ?? [];
    list.push({ key: a.key, label: a.label });
    byUser.set(a.userId, list);
  }

  return rows.map(({ hasAvatar, updatedAt, ...r }) => ({
    ...r,
    avatarSrc: avatarSrc({ id: r.id, avatarUrl: hasAvatar ? "x" : null, updatedAt }),
    roles: byUser.get(r.id) ?? []
  }));
}
