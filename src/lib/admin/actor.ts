import "server-only";

import { redirect } from "next/navigation";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db/client";
import { adminUserRoles, adminRoles, users, adminAuditLog } from "@/db/schema";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { recordAudit } from "@/lib/admin/audit";
import {
  can,
  canAll,
  canAny,
  effectivePermissions,
  ROLE_LABELS,
  ROLE_DESCRIPTIONS,
  type AdminRoleKey,
  type Permission
} from "@/lib/admin/permissions";

/**
 * The admin session: who you are, what roles you hold, what that adds up to.
 *
 * Resolved once per request and passed down as `AdminActor`, so a page never
 * re-queries its own roles and, more importantly, so a page cannot accidentally
 * make its own decision about whether the visitor is allowed to see it. The
 * gate is this function; the layout calls it; everything below trusts it.
 *
 * Two checks, in this order, and the order is the security argument:
 *
 *   1. The account must be an administrator at all (`users.role === "ADMIN"`).
 *      This is the coarse gate the middleware also applies, checked here again
 *      because the middleware is an optimisation, not the authority.
 *   2. The account must hold at least one role in `admin_user_roles`.
 *
 * A user with `role = ADMIN` but no assigned role is refused. An account is
 * never an administrator merely because someone flipped a column — authority
 * comes from an assignment that is recorded, attributable and revocable.
 */

export type AdminActor = {
  user: CurrentUser;
  roles: AdminRoleKey[];
  /** The union of what those roles permit, resolved once. */
  permissions: Permission[];
  /** True for SUPER_ADMIN — used to decide whether to offer the role screens. */
  isSuperAdmin: boolean;
};

/** Every role the platform recognises, for the admin's own profile display. */
export const ALL_ROLES: { key: AdminRoleKey; label: string; description: string }[] = (
  Object.keys(ROLE_LABELS) as AdminRoleKey[]
).map((key) => ({ key, label: ROLE_LABELS[key], description: ROLE_DESCRIPTIONS[key] }));

/**
 * Load the roles held by a user. Read from the assignment table, never from a
 * token or a cookie: a role revoked mid-session must stop applying immediately,
 * not at the end of the session.
 */
export async function getAdminRoles(userId: string): Promise<AdminRoleKey[]> {
  const rows = await db
    .select({ key: adminRoles.key })
    .from(adminUserRoles)
    .innerJoin(adminRoles, eq(adminUserRoles.roleId, adminRoles.id))
    .where(eq(adminUserRoles.userId, userId));

  return rows.map((r) => r.key);
}

/**
 * The authoritative admin gate. Redirects rather than throwing, so a
 * non-administrator simply never receives an admin screen.
 */
export async function requireAdmin(returnTo?: string): Promise<AdminActor> {
  const user = await getCurrentUser();

  if (!user) {
    const qs = returnTo ? `?next=${encodeURIComponent(returnTo)}` : "";
    redirect(`/login${qs}`);
  }

  // Check 1: the coarse gate.
  if (user.role !== "ADMIN") {
    // A signed-in non-administrator gets a plain refusal, not a redirect loop.
    // Sending them to /admin would land them back here forever.
    redirect("/account?error=You+do+not+have+access+to+the+admin+area.");
  }

  // Check 2: an actual role assignment.
  const roles = await getAdminRoles(user.id);
  if (roles.length === 0) {
    redirect("/account?error=Your+administrator+access+is+awaiting+a+role+assignment.");
  }

  return {
    user,
    roles,
    permissions: effectivePermissions(roles),
    isSuperAdmin: roles.includes("SUPER_ADMIN")
  };
}

/**
 * Require a specific permission, or send the administrator somewhere they can
 * do something about it.
 *
 * Authorization failures inside the admin area go to a page that explains the
 * refusal and names the missing permission, rather than to the dashboard — an
 * administrator who followed a real link deserves to know why it did not open.
 * The message is safe to show: it names a permission from our own registry, and
 * says nothing about whether the resource exists.
 */
export async function requirePermission(
  permission: Permission,
  returnTo?: string
): Promise<AdminActor> {
  const actor = await requireAdmin(returnTo);
  if (!can(actor.roles, permission)) {
    await recordDenial(actor, [permission], returnTo);
    const qs = new URLSearchParams({
      error: `You do not have the ${permission} permission.`,
      permission
    });
    redirect(`/admin/forbidden?${qs.toString()}`);
  }
  return actor;
}

/** Require all of a set — for a page that genuinely needs the combination. */
export async function requirePermissions(
  permissions: readonly Permission[],
  returnTo?: string
): Promise<AdminActor> {
  const actor = await requireAdmin(returnTo);
  if (!canAll(actor.roles, permissions)) {
    await recordDenial(actor, permissions, returnTo);
    const qs = new URLSearchParams({
      error: `You need all of these permissions: ${permissions.join(", ")}.`,
      permission: permissions.join(",")
    });
    redirect(`/admin/forbidden?${qs.toString()}`);
  }
  return actor;
}

/**
 * A refused attempt, written before the redirect.
 *
 * A denial is a consequential administrative event in its own right: it is how
 * someone notices that an account has been given access to a screen it should
 * not reach, or that a role was revoked and a stale tab is still open. Without
 * it the audit log only records what people were allowed to do, which is the
 * half that was never in question.
 *
 * `attempted` is the path that was refused. It is the administrator's own
 * navigation, not user-supplied content, and it is the one field here that
 * could carry anything odd — it is stored as a path and re-escaped on render.
 */
async function recordDenial(
  actor: AdminActor,
  missing: readonly Permission[],
  attempted?: string
): Promise<void> {
  await recordAudit({
    actorId: actor.user.id,
    actorName: actor.user.name,
    action: "access.denied",
    resource: "permission",
    resourceId: missing.join(","),
    newValue: { missing, attempted: attempted ?? null }
  });
}

/**
 * The server-action counterpart of `requirePermission`.
 *
 * Server actions are reachable by anyone who knows their URL — the UI hiding a
 * button is not a control, and an action must never assume its form was only
 * ever rendered for someone allowed to submit it. Actions call this instead of
 * trusting the page that rendered them, and it throws rather than redirecting,
 * because a redirect inside an action after the work is done would report
 * failure for something that succeeded.
 *
 * The thrown message is deliberately generic. An unauthorized caller learns that
 * they are not permitted, and nothing about what they tried to reach.
 */
export async function assertPermission(permission: Permission): Promise<AdminActor> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    throw new Error("Not authorised.");
  }

  const roles = await getAdminRoles(user.id);
  if (roles.length === 0 || !can(roles, permission)) {
    throw new Error("Not authorised.");
  }

  return {
    user,
    roles,
    permissions: effectivePermissions(roles),
    isSuperAdmin: roles.includes("SUPER_ADMIN")
  };
}

/**
 * Require every permission in a set, resolving the roles once.
 *
 * Deliberately not a loop of `assertPermission` calls: that would re-read the
 * session and re-query the assignments for each permission, and the point of a
 * set is that it is one decision.
 */
export async function assertPermissions(permissions: readonly Permission[]): Promise<AdminActor> {
  const required = permissions.length > 0 ? permissions : (["dashboard.view"] as const);
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") throw new Error("Not authorised.");

  const roles = await getAdminRoles(user.id);
  if (!canAll(roles, required)) throw new Error("Not authorised.");

  return {
    user,
    roles,
    permissions: effectivePermissions(roles),
    isSuperAdmin: roles.includes("SUPER_ADMIN")
  };
}

/**
 * The `{ id, name }` pair `recordChange` wants, taken from a resolved actor.
 *
 * Lives here rather than in `audit.ts` because the dependency runs one way:
 * `actor.ts` already imports the audit writer, and a helper in `audit.ts`
 * reaching back for `AdminActor` would close the loop.
 */
export function auditActor(actor: AdminActor): { id: string; name: string } {
  return { id: actor.user.id, name: actor.user.name };
}

/**
 * The actor in the shape the `user-policy` guards want.
 *
 * `AdminActor` nests the id under `user`; the guards take it flat, because they
 * are written to be callable from a server action with nothing but the pieces
 * they check. Adapted here rather than by loosening `GuardActor` — that type
 * requiring `id` is what lets `mayTargetAccount` refuse self-targeting, and
 * weakening it to make a call site shorter would be trading a real check for
 * tidiness.
 */
export function guardActor(actor: AdminActor): { id: string; isSuperAdmin: boolean } {
  return { id: actor.user.id, isSuperAdmin: actor.isSuperAdmin };
}

/**
 * True when the actor holds any of these permissions. For hiding UI, never for
 * gating it — a hidden button is not a control, and the action behind it calls
 * `assertPermission` regardless of what the page chose to render.
 */
export function actorCan(
  actor: AdminActor,
  permissions: Permission | readonly Permission[]
): boolean {
  return typeof permissions === "string"
    ? can(actor.roles, permissions)
    : canAny(actor.roles, permissions);
}

/**
 * Record that an administrator used the admin area.
 *
 * Called from the admin layout, so it covers every route and every way in — but
 * deliberately throttled. The layout renders on every navigation, and an audit
 * log that records one entry per page view is a log nobody reads; what a
 * reviewer needs is "when did this person last work here", not a keystroke trace.
 * One entry per actor per interval, ordered by the database rather than by
 * process memory so a multi-instance deployment behaves the same way.
 */
const ACCESS_INTERVAL_MS = 60 * 60 * 1000;

export async function recordAdminAccess(actor: AdminActor, action = "session.access") {
  const since = new Date(Date.now() - ACCESS_INTERVAL_MS);
  const [last] = await db
    .select({ createdAt: adminAuditLog.createdAt })
    .from(adminAuditLog)
    .where(
      and(
        eq(adminAuditLog.actorId, actor.user.id),
        eq(adminAuditLog.action, action),
        gte(adminAuditLog.createdAt, since)
      )
    )
    .orderBy(desc(adminAuditLog.createdAt))
    .limit(1);

  if (last) return;

  await recordAudit({
    actorId: actor.user.id,
    actorName: actor.user.name,
    action,
    resource: "session",
    resourceId: actor.user.id
  });
}

/** How many assignments exist per role, for the roles screen. Never cached. */
export async function getRoleAssignmentCounts(): Promise<Map<AdminRoleKey, number>> {
  const rows = await db
    .select({ key: adminRoles.key, holders: count(adminUserRoles.id) })
    .from(adminRoles)
    .leftJoin(adminUserRoles, eq(adminUserRoles.roleId, adminRoles.id))
    .groupBy(adminRoles.id);

  return new Map(rows.map((r) => [r.key, Number(r.holders)]));
}

/** Total number of role assignments across every role. */
export async function getAdminStaffCounts() {
  const [row] = await db.select({ n: count() }).from(adminUserRoles);
  return { assignments: Number(row.n) };
}

/** The administrators currently holding a given role. */
export async function getAdminsWithRole(role: AdminRoleKey) {
  const [roleRow] = await db
    .select({ id: adminRoles.id })
    .from(adminRoles)
    .where(eq(adminRoles.key, role))
    .limit(1);
  if (!roleRow) return [];

  return db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(adminUserRoles)
    .innerJoin(users, eq(adminUserRoles.userId, users.id))
    .where(eq(adminUserRoles.roleId, roleRow.id));
}

/** Names of every role, for the audit log's display of a role-key column. */
export async function getRoleKeysById(): Promise<Map<string, AdminRoleKey>> {
  const rows = await db.select({ id: adminRoles.id, key: adminRoles.key }).from(adminRoles);
  return new Map(rows.map((r) => [r.id, r.key]));
}
