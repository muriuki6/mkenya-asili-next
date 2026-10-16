import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUserDetail } from "@/lib/queries/admin";
import { getAdminAssignments } from "@/lib/admin/user-management";
import { requirePermission, actorCan, guardActor } from "@/lib/admin/actor";
import { grantableRoles } from "@/lib/admin/user-policy";
import { ROLE_LABELS } from "@/lib/admin/permissions";
import { Chip } from "@/components/ui/SectionHeader";
import { Field, Select } from "@/components/ui/Field";
import { formatDate } from "@/lib/money";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  disableAdminAction,
  grantRoleAction,
  restoreAdminAction,
  revokeRoleAction
} from "@/lib/admin-actions/users";

export const metadata: Metadata = { title: "Admin · Staff member" };

function Notice({ notice, error }: { notice?: string; error?: string }) {
  if (!notice && !error) return null;
  return (
    <p
      className={`mt-6 border-l-2 pl-4 text-[0.9375rem] ${
        error ? "border-danger text-danger" : "border-brand text-brand"
      }`}
    >
      {error ?? notice}
    </p>
  );
}

/**
 * One administrator: their roles, and the two things a super admin can do about
 * them.
 *
 * The page is visible to anyone who may view staff, but the role controls are
 * rendered only for `roles.manage` and the disable controls only for
 * `admins.disable`. Those are separate permissions on purpose, so a future role
 * that may disable staff does not automatically get to promote them.
 *
 * The "you cannot change your own roles" message is not decoration either: the
 * server refuses it, and saying so up front is the difference between a guard
 * that looks like a rule and one that looks like a bug.
 */
export default async function AdminStaffDetailPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { notice?: string; error?: string };
}) {
  const actor = await requirePermission("admins.view", `/admin/admins/${params.id}`);
  const user = await getUserDetail(params.id);
  if (!user) notFound();

  if (user.role !== "ADMIN") {
    return (
      <div className="max-w-3xl">
        <Link
          href="/admin/admins"
          className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
        >
          &larr; Staff
        </Link>
        <h1 className="mt-3 text-title-sm text-ink">Not an administrator</h1>
        <p className="mt-2 text-[0.9375rem] text-stone">
          {user.name} is a {user.role.toLowerCase()} account, so there is nothing to assign here.{" "}
          <Link href={`/admin/users/${user.id}`} className="text-brand underline underline-offset-4">
            Open their account
          </Link>
          .
        </p>
      </div>
    );
  }

  const assignments = await getAdminAssignments(user.id);
  const held = new Set(assignments.map((a) => a.key));
  const isSelf = user.id === actor.user.id;

  const canManageRoles = actorCan(actor, "roles.manage") && !isSelf;
  const canDisable = actorCan(actor, "admins.disable") && !isSelf;

  // Only offer roles the actor could actually grant, and only those not already
  // held. `grantRole` re-checks, so this is a convenience — but offering a role
  // that is guaranteed to be refused makes the screen look broken. The rule
  // itself is `grantableRoles`, shared with the new-administrator screen.
  const grantable = grantableRoles(guardActor(actor), assignments.map((a) => a.key));

  return (
    <div className="max-w-3xl">
      <div className="border-b border-ink/15 pb-6">
        <Link
          href="/admin/admins"
          className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
        >
          &larr; Staff
        </Link>
        <h1 className="mt-3 text-title-sm text-ink">{user.name}</h1>
        <p className="mt-1.5 text-[0.9375rem] text-stone">{user.email}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {user.disabledAt ? <Chip tone="danger">disabled</Chip> : <Chip tone="brand">active</Chip>}
          {assignments.length === 0 ? <Chip tone="ink">no roles</Chip> : null}
        </div>
      </div>

      <Notice notice={searchParams.notice} error={searchParams.error} />

      <section className="mt-10">
        <h2 className="font-mono text-label uppercase tracking-wider text-stone">Roles</h2>
        {assignments.length === 0 ? (
          <p className="mt-3 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
            No role assigned. This account has the ADMIN flag but no assignment, so it is refused at
            the gate and can reach nothing.
          </p>
        ) : (
          <ul className="mt-4 border-t border-ink/10">
            {assignments.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-ink/10 py-4"
              >
                <div className="min-w-0">
                  <Chip tone={a.key === "SUPER_ADMIN" ? "danger" : "neutral"}>{a.label}</Chip>
                  <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-stone">
                    {a.description}
                  </p>
                  <p className="mt-1 font-mono text-label uppercase tracking-wider text-stone">
                    Granted {formatDate(a.grantedAt)}
                    {a.grantedBy ? ` by ${a.grantedBy}` : ""}
                  </p>
                </div>

                {canManageRoles ? (
                  <form action={revokeRoleAction}>
                    <input type="hidden" name="id" value={user.id} />
                    <input type="hidden" name="role" value={a.key} />
                    <ConfirmSubmitButton
                      confirmText={`Revoke ${a.label} from ${user.email}? They lose that access immediately.`}
                      className="text-xs font-semibold text-danger hover:underline"
                    >
                      Revoke
                    </ConfirmSubmitButton>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {actorCan(actor, "roles.manage") && isSelf ? (
          <p className="mt-4 max-w-prose text-meta leading-relaxed text-stone">
            You cannot change your own roles. Another super admin has to do it &mdash; a self-grant is
            how a narrow admin quietly widens their own access, and it is never necessary.
          </p>
        ) : null}

        {canManageRoles && grantable.length > 0 ? (
          <form action={grantRoleAction} className="mt-8 border-t border-ink/10 pt-6">
            <Field
              label="Grant a role"
              htmlFor="grant-role"
              hint="Takes effect on their next request, not at the end of their session."
            >
              <Select id="grant-role" name="role" defaultValue="">
                <option value="" disabled>
                  Choose a role
                </option>
                {grantable.map((key) => (
                  <option key={key} value={key}>
                    {ROLE_LABELS[key]}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="mt-4">
              <ConfirmSubmitButton
                confirmText="Grant this role?"
                className="rounded-[3px] bg-ink px-4 py-2 font-mono text-label uppercase tracking-wider text-bone transition-opacity hover:opacity-90"
              >
                Grant role
              </ConfirmSubmitButton>
            </div>
          </form>
        ) : null}
      </section>

      {actorCan(actor, "admins.disable") && isSelf ? (
        <p className="mt-10 max-w-prose border-t border-ink/15 pt-6 text-meta leading-relaxed text-stone">
          You cannot disable your own account. Ask another super admin.
        </p>
      ) : null}

      {canDisable ? (
        <section className="mt-10 border-t border-ink/15 pt-8">
          <h2 className="font-mono text-label uppercase tracking-wider text-stone">
            {user.disabledAt ? "Restore" : "Disable"}
          </h2>
          {user.disabledAt ? (
            <>
              <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                Disabled {formatDate(user.disabledAt)}. Restoring gives them back the access their
                roles already grant.
              </p>
              <form action={restoreAdminAction} className="mt-4">
                <input type="hidden" name="id" value={user.id} />
                <ConfirmSubmitButton
                  confirmText={`Restore ${user.email}?`}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Restore administrator
                </ConfirmSubmitButton>
              </form>
            </>
          ) : (
            <>
              <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                Ends every session at once and blocks sign-in. The account and its history are kept,
                so the audit log still reads correctly.
              </p>
              <form action={disableAdminAction} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={user.id} />
                <Field label="Reason" htmlFor="disable-reason">
                  <textarea
                    id="disable-reason"
                    name="reason"
                    required
                    minLength={5}
                    rows={3}
                    className="w-full rounded-[3px] border border-ink/20 bg-bone px-3.5 py-2 text-[0.9375rem] text-ink focus:border-brand focus:outline-none"
                  />
                </Field>
                <ConfirmSubmitButton
                  confirmText={`Disable ${user.email}? They are signed out immediately.`}
                  className="text-xs font-semibold text-danger hover:underline"
                >
                  Disable administrator
                </ConfirmSubmitButton>
              </form>
            </>
          )}
        </section>
      ) : null}

      <p className="mt-12 max-w-prose border-t border-ink/15 pt-6 text-meta leading-relaxed text-stone">
        Every change on this page is written to the audit log with the role, the reason and the
        person who made it. Revoking the last super admin is refused, because it would leave nobody
        able to assign roles.
      </p>
    </div>
  );
}
