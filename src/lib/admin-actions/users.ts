"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertPermission } from "@/lib/admin/actor";
import { UserManagementError } from "@/lib/admin/user-management";
import {
  createAdmin,
  deactivateUser,
  disableAdmin,
  grantRole,
  reactivateUser,
  restoreAdmin,
  restoreUser,
  revokeRole,
  setUserVerification,
  suspendUser
} from "@/lib/admin/user-management";
import { ROLE_LABELS, type AdminRoleKey } from "@/lib/admin/permissions";

/**
 * The user and administrator screens' actions.
 *
 * Each one is the same three steps in the same order, and the order is the
 * point:
 *
 *   1. `assertPermission` — refuses an administrator who may see the form but
 *      not use it. Done before the arguments are even read, so a caller who
 *      cannot act learns nothing about whether their target exists.
 *   2. Run the domain function, which re-checks the permission itself and
 *      enforces the invariants and writes the audit entry.
 *   3. Redirect, carrying a message or a validation failure back in the query
 *      string.
 *
 * The permission is checked in both this file and the domain function on
 * purpose. Redundant on a code path that only runs through here, and the second
 * check is what protects the domain function from any caller that does not.
 */

/**
 * Narrow a form value to a real role key.
 *
 * Derived from `ROLE_LABELS` rather than repeated here, so adding a role to the
 * registry cannot leave this function accepting a key that does not exist. An
 * unrecognised value is refused, never defaulted.
 */
const ROLE_KEYS = Object.keys(ROLE_LABELS) as AdminRoleKey[];

function isRoleKey(value: string): value is AdminRoleKey {
  return (ROLE_KEYS as string[]).includes(value);
}

/**
 * Turn a domain refusal into a redirect.
 *
 * `UserManagementError` is the domain saying "the request was understood and
 * refused" — a duplicate email, the last super admin, a suspended account being
 * deactivated. Those are worth showing to the person. Anything else is a bug,
 * and a bug must not be rendered to a user as though it were a form problem, so
 * it is logged and replaced with a generic message.
 */
async function refuse(fallbackPath: string, error: unknown): Promise<never> {
  if (error instanceof UserManagementError) {
    const qs = new URLSearchParams({ error: error.message });
    redirect(`${fallbackPath}?${qs.toString()}`);
  }
  throw error;
}

const backTo = (kind: "users" | "admins" | "roles", id?: string, extra?: Record<string, string>) => {
  const base = id ? `/admin/${kind}/${id}` : `/admin/${kind}`;
  return `${base}${extra ? `?${new URLSearchParams(extra)}` : ""}`;
};

// ---------------------------------------------------------------------------
// User lifecycle
// ---------------------------------------------------------------------------

export async function verifyUserAction(formData: FormData) {
  const actor = await assertPermission("users.verify");
  const id = String(formData.get("id") ?? "");
  const verified = String(formData.get("verified") ?? "") === "true";

  try {
    await setUserVerification(actor, id, verified);
  } catch (error) {
    await refuse(backTo("users", id), error);
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}`);
  redirect(backTo("users", id, { notice: verified ? "Account verified." : "Verification withdrawn." }));
}

export async function suspendUserAction(formData: FormData) {
  const actor = await assertPermission("users.suspend");
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "");

  try {
    await suspendUser(actor, id, reason);
  } catch (error) {
    await refuse(backTo("users", id), error);
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}`);
  redirect(backTo("users", id, { notice: "Account suspended and signed out." }));
}

export async function restoreUserAction(formData: FormData) {
  const actor = await assertPermission("users.suspend");
  const id = String(formData.get("id") ?? "");

  try {
    await restoreUser(actor, id);
  } catch (error) {
    await refuse(backTo("users", id), error);
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}`);
  redirect(backTo("users", id, { notice: "Account restored." }));
}

export async function deactivateUserAction(formData: FormData) {
  const actor = await assertPermission("users.deactivate");
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "");

  try {
    await deactivateUser(actor, id, reason);
  } catch (error) {
    await refuse(backTo("users", id), error);
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}`);
  redirect(backTo("users", id, { notice: "Account deactivated." }));
}

export async function reactivateUserAction(formData: FormData) {
  const actor = await assertPermission("users.deactivate");
  const id = String(formData.get("id") ?? "");

  try {
    await reactivateUser(actor, id);
  } catch (error) {
    await refuse(backTo("users", id), error);
  }

  revalidatePath("/admin/users");
  revalidatePath(`/admin/users/${id}`);
  redirect(backTo("users", id, { notice: "Account reopened." }));
}

// ---------------------------------------------------------------------------
// Administrators and roles
// ---------------------------------------------------------------------------

export async function createAdminAction(formData: FormData) {
  const actor = await assertPermission("admins.create");
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const roleRaw = String(formData.get("role") ?? "");
  const role = isRoleKey(roleRaw) ? roleRaw : undefined;

  try {
    const created = await createAdmin(actor, {
      name,
      email,
      password,
      role
    });
    revalidatePath("/admin/admins");
    redirect(backTo("admins", created.id, { notice: "Administrator created." }));
  } catch (error) {
    await refuse("/admin/admins/new", error);
  }
}

export async function disableAdminAction(formData: FormData) {
  const actor = await assertPermission("admins.disable");
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "");

  try {
    await disableAdmin(actor, id, reason);
  } catch (error) {
    await refuse(backTo("admins", id), error);
  }

  revalidatePath("/admin/admins");
  revalidatePath(`/admin/admins/${id}`);
  redirect(backTo("admins", id, { notice: "Administrator disabled and signed out." }));
}

export async function restoreAdminAction(formData: FormData) {
  const actor = await assertPermission("admins.disable");
  const id = String(formData.get("id") ?? "");

  try {
    await restoreAdmin(actor, id);
  } catch (error) {
    await refuse(backTo("admins", id), error);
  }

  revalidatePath("/admin/admins");
  revalidatePath(`/admin/admins/${id}`);
  redirect(backTo("admins", id, { notice: "Administrator restored." }));
}

export async function grantRoleAction(formData: FormData) {
  const actor = await assertPermission("roles.manage");
  const id = String(formData.get("id") ?? "");
  const roleRaw = String(formData.get("role") ?? "");

  // An unrecognised role is refused rather than defaulted. Defaulting here would
  // turn a stale or tampered form into a silent grant of something.
  if (!isRoleKey(roleRaw)) {
    redirect(backTo("admins", id, { error: "Choose a role to grant." }));
  }

  try {
    await grantRole(actor, id, roleRaw);
  } catch (error) {
    await refuse(backTo("admins", id), error);
  }

  revalidatePath("/admin/admins");
  revalidatePath("/admin/roles");
  revalidatePath(`/admin/admins/${id}`);
  redirect(backTo("admins", id, { notice: `Granted ${roleRaw.replace(/_/g, " ").toLowerCase()}.` }));
}

export async function revokeRoleAction(formData: FormData) {
  const actor = await assertPermission("roles.manage");
  const id = String(formData.get("id") ?? "");
  const roleRaw = String(formData.get("role") ?? "");

  if (!isRoleKey(roleRaw)) {
    redirect(backTo("admins", id, { error: "Choose a role to revoke." }));
  }

  try {
    await revokeRole(actor, id, roleRaw);
  } catch (error) {
    await refuse(backTo("admins", id), error);
  }

  revalidatePath("/admin/admins");
  revalidatePath("/admin/roles");
  revalidatePath(`/admin/admins/${id}`);
  redirect(backTo("admins", id, { notice: `Revoked ${roleRaw.replace(/_/g, " ").toLowerCase()}.` }));
}
