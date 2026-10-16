/**
 * The rules that stop an administrator from widening their own authority.
 *
 * Pulled out of `user-management.ts` and given no database access on purpose.
 * These are the checks that decide whether a *consequential* request is allowed,
 * and an escalation bug in them is the kind that cannot be undone after the fact
 * — a compromised SHOP_ADMIN account that can promote itself owns the platform.
 * So they are pure functions, in one file, named for the thing they forbid, and
 * covered exhaustively by `tests/user-policy.test.ts` for every role.
 *
 * The shape is a verdict rather than a boolean, because the caller has to show
 * the administrator *why*, and a bare `false` throws that away at the exact
 * moment it is needed. `requireAdmin` and the actions still do the permission
 * check; these functions only answer "even having that permission, may you?"
 *
 * The division of labour:
 *
 *   permissions.ts  who holds what        (the authority table)
 *   user-policy.ts  what they may do with it (the escalation guards)
 *   user-management.ts  doing it, and writing the audit entry
 */

import type { AdminRoleKey } from "./permissions";

export type Verdict = { allowed: true } | { allowed: false; reason: string };

const OK: Verdict = { allowed: true };

function refuse(reason: string): Verdict {
  return { allowed: false, reason };
}

/** What the guards need to know about the person making the request. */
export type GuardActor = {
  id: string;
  isSuperAdmin: boolean;
};

/**
 * May this actor act on this account at all?
 *
 * Self-targeting is refused for every state change an admin can make to an
 * account, including their own. The reason is not that self-harm is likely but
 * that a self-guard is the one check an attacker with a stolen admin session
 * cannot talk their way past, and because locking yourself out mid-session
 * leaves the platform with one fewer person who can undo a mistake.
 */
export function mayTargetAccount(actor: GuardActor, targetId: string, what: string): Verdict {
  if (actor.id === targetId) {
    return refuse(`You cannot ${what} your own account.`);
  }
  return OK;
}

/**
 * May this actor grant this role to that account?
 *
 * Two independent guards:
 *
 *  1. Only a super admin may grant SUPER_ADMIN. A SHOP_ADMIN who could mint a
 *     SUPER_ADMIN would make the entire authority table decorative.
 *  2. Nobody grants themselves anything, above.
 *
 * The first is checked here as well as by `roles.manage` in the registry. That
 * looks redundant — SUPER_ADMIN is the only holder of `roles.manage` today — and
 * it is still worth having, because the registry is a table someone will edit
 * and this is the check that must not be forgotten when they do.
 */
export function mayGrantRole(
  actor: GuardActor,
  role: AdminRoleKey,
  targetId: string
): Verdict {
  const self = mayTargetAccount(actor, targetId, "change the roles of");
  if (!self.allowed) return self;

  if (role === "SUPER_ADMIN" && !actor.isSuperAdmin) {
    return refuse("Only a super admin can grant super admin.");
  }

  return OK;
}

/**
 * May this actor revoke this role from that account?
 *
 * The third guard is the one with teeth: `remainingSuperAdmins` is counted
 * inside the same transaction as the revocation, and removing the last super
 * admin is refused. Otherwise a single misclick — or a script that revokes a
 * role from a list of departing staff — leaves nobody able to assign roles, and
 * recovery means a direct database edit.
 */
export function mayRevokeRole(
  actor: GuardActor,
  role: AdminRoleKey,
  targetId: string,
  remainingSuperAdmins: number
): Verdict {
  const self = mayTargetAccount(actor, targetId, "change the roles of");
  if (!self.allowed) return self;

  if (role === "SUPER_ADMIN" && !actor.isSuperAdmin) {
    return refuse("Only a super admin can revoke super admin.");
  }

  if (role === "SUPER_ADMIN" && remainingSuperAdmins <= 0) {
    return refuse("This is the last super admin. Grant it to someone else first.");
  }

  return OK;
}

/**
 * Which roles may this actor see offered when granting?
 *
 * Used to build the picker, so the form never presents a choice that is
 * guaranteed to be refused. Never a substitute for `mayGrantRole`, which runs
 * again on the server; this only decides what to draw.
 */
export function grantableRoles(actor: GuardActor, held: readonly AdminRoleKey[]): AdminRoleKey[] {
  return ALL_ROLE_KEYS.filter((key) => {
    if (held.includes(key)) return false;
    if (key === "SUPER_ADMIN" && !actor.isSuperAdmin) return false;
    return true;
  });
}

const ALL_ROLE_KEYS: AdminRoleKey[] = [
  "SUPER_ADMIN",
  "SHOP_ADMIN",
  "CONTENT_ADMIN",
  "COMMUNITY_ADMIN",
  "MODERATOR",
  "SUPPORT_ADMIN",
  "ANALYTICS_ADMIN"
];
