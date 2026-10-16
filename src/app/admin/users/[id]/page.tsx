import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getUserDetail } from "@/lib/queries/admin";
import { getAdminAssignments } from "@/lib/admin/user-management";
import { requirePermission, actorCan } from "@/lib/admin/actor";
import { Chip } from "@/components/ui/SectionHeader";
import { formatDate } from "@/lib/money";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  deactivateUserAction,
  reactivateUserAction,
  restoreUserAction,
  suspendUserAction,
  verifyUserAction
} from "@/lib/admin-actions/users";

export const metadata: Metadata = { title: "Admin · Account" };

const STATUS_TONE = {
  ACTIVE: "brand",
  SUSPENDED: "ink",
  DEACTIVATED: "danger"
} as const;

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

/** A labelled row of account facts. Values are real columns, never derived guesses. */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink/10 py-3">
      <dt className="font-mono text-label uppercase tracking-wider text-stone">{label}</dt>
      <dd className="text-[0.9375rem] text-ink">{children}</dd>
    </div>
  );
}

/**
 * One account, and the lifecycle actions available on it.
 *
 * The page requires `users.view` and then checks each action separately, because
 * the permissions are genuinely different: a moderator may suspend and verify
 * but not close an account, and support may neither. Rendering the subset the
 * actor holds is a convenience; the actions themselves re-check, so removing a
 * button changes nothing about what a direct call can do.
 */
export default async function AdminUserDetailPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { notice?: string; error?: string };
}) {
  const actor = await requirePermission("users.view", `/admin/users/${params.id}`);
  const user = await getUserDetail(params.id);
  if (!user) notFound();

  const isAdmin = user.role === "ADMIN";
  const assignments = isAdmin ? await getAdminAssignments(user.id) : [];
  const isSelf = user.id === actor.user.id;

  const canVerify = actorCan(actor, "users.verify");
  const canSuspend = actorCan(actor, "users.suspend");
  const canDeactivate = actorCan(actor, "users.deactivate");

  const status = (user.status ?? "ACTIVE") as keyof typeof STATUS_TONE;

  return (
    <div className="max-w-3xl">
      <div className="border-b border-ink/15 pb-6">
        <Link
          href="/admin/users"
          className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
        >
          &larr; All users
        </Link>
        <h1 className="mt-3 text-title-sm text-ink">{user.name}</h1>
        <p className="mt-1.5 text-[0.9375rem] text-stone">{user.email}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Chip tone={STATUS_TONE[status] ?? "neutral"}>
            {(user.status ?? "ACTIVE").replace(/_/g, " ").toLowerCase()}
          </Chip>
          <Chip tone={user.role === "ADMIN" ? "danger" : user.role === "ARTISAN" ? "brand" : "neutral"}>
            {user.role}
          </Chip>
          {user.isVerified ? <Chip tone="brand">verified</Chip> : <Chip tone="neutral">unverified</Chip>}
          {user.disabledAt ? <Chip tone="danger">admin disabled</Chip> : null}
        </div>
      </div>

      <Notice notice={searchParams.notice} error={searchParams.error} />

      <dl className="mt-10">
        <Fact label="Joined">{formatDate(user.createdAt)}</Fact>
        <Fact label="Last change">{formatDate(user.updatedAt)}</Fact>
        <Fact label="Verified">
          {user.isVerified && user.verifiedAt ? formatDate(user.verifiedAt) : "not verified"}
        </Fact>
        {user.suspendedAt ? (
          <Fact label="Suspended">
            {formatDate(user.suspendedAt)} &mdash; {user.suspendedReason}
          </Fact>
        ) : null}
        {user.deactivatedAt ? (
          <Fact label="Deactivated">{formatDate(user.deactivatedAt)}</Fact>
        ) : null}
        {user.disabledAt ? <Fact label="Admin disabled">{formatDate(user.disabledAt)}</Fact> : null}
        {isAdmin && assignments.length > 0 ? (
          <Fact label="Roles">{assignments.map((a) => a.label).join(", ")}</Fact>
        ) : null}
        {isAdmin && assignments.length === 0 ? (
          <Fact label="Roles">
            <span className="text-stone">none &mdash; this account cannot reach the admin area</span>
          </Fact>
        ) : null}
      </dl>

      {(canVerify || canSuspend || canDeactivate) && (
        <div className="mt-12 space-y-10 border-t border-ink/15 pt-8">
          {/* Verification is a claim about a person, so it is a separate
              permission and a separate form from anything that changes access. */}
          {canVerify && (
            <section>
              <h2 className="font-mono text-label uppercase tracking-wider text-stone">Verification</h2>
              <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                {user.isVerified
                  ? "Withdraw confirmation that this person's identity has been checked."
                  : "Confirm that this person's identity has been checked."}
              </p>
              <form action={verifyUserAction} className="mt-4">
                <input type="hidden" name="id" value={user.id} />
                <input type="hidden" name="verified" value={user.isVerified ? "false" : "true"} />
                <ConfirmSubmitButton
                  confirmText={
                    user.isVerified
                      ? "Withdraw verification from this account?"
                      : "Mark this account as verified?"
                  }
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  {user.isVerified ? "Withdraw verification" : "Mark as verified"}
                </ConfirmSubmitButton>
              </form>
            </section>
          )}

          {canSuspend && user.status === "SUSPENDED" && (
            <section>
              <h2 className="font-mono text-label uppercase tracking-wider text-stone">
                Suspension
              </h2>
              <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                Lifts the suspension and signs them back in. The suspension stays in the audit log.
              </p>
              <form action={restoreUserAction} className="mt-4">
                <input type="hidden" name="id" value={user.id} />
                <ConfirmSubmitButton
                  confirmText="Restore this account?"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Restore account
                </ConfirmSubmitButton>
              </form>
            </section>
          )}

          {canSuspend && user.status === "ACTIVE" && !isSelf && (
            <section>
              <h2 className="font-mono text-label uppercase tracking-wider text-stone">Suspend</h2>
              <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                Ends every session immediately. The account keeps its orders and history and can be
                restored. A reason is required and is shown on the account and in the audit log.
              </p>
              <form action={suspendUserAction} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={user.id} />
                <div>
                  <label
                    htmlFor="suspend-reason"
                    className="mb-1.5 block font-mono text-label uppercase tracking-wider text-stone"
                  >
                    Reason
                  </label>
                  <textarea
                    id="suspend-reason"
                    name="reason"
                    required
                    minLength={5}
                    rows={3}
                    className="w-full rounded-[3px] border border-ink/20 bg-bone px-3.5 py-2 text-[0.9375rem] text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <ConfirmSubmitButton
                  confirmText={`Suspend ${user.email}? They will be signed out immediately.`}
                  className="text-xs font-semibold text-brand-deep hover:underline"
                >
                  Suspend account
                </ConfirmSubmitButton>
              </form>
            </section>
          )}

          {canDeactivate && user.status === "DEACTIVATED" && (
            <section>
              <h2 className="font-mono text-label uppercase tracking-wider text-stone">
                Deactivated account
              </h2>
              <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                Reopens a closed account. A super admin may do this, and the reopening is recorded.
              </p>
              <form action={reactivateUserAction} className="mt-4">
                <input type="hidden" name="id" value={user.id} />
                <ConfirmSubmitButton
                  confirmText={`Reopen ${user.email}?`}
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Reopen account
                </ConfirmSubmitButton>
              </form>
            </section>
          )}

          {canDeactivate && user.status !== "DEACTIVATED" && !isSelf && (
            <section>
              <h2 className="font-mono text-label uppercase tracking-wider text-stone">
                Deactivate account
              </h2>
              <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                Closes the account and signs them out. The row is kept so orders and ledger entries
                still read correctly. Only a super admin can close an account or reopen one.
              </p>
              <form action={deactivateUserAction} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={user.id} />
                <div>
                  <label
                    htmlFor="deactivate-reason"
                    className="mb-1.5 block font-mono text-label uppercase tracking-wider text-stone"
                  >
                    Reason
                  </label>
                  <textarea
                    id="deactivate-reason"
                    name="reason"
                    required
                    minLength={5}
                    rows={3}
                    className="w-full rounded-[3px] border border-ink/20 bg-bone px-3.5 py-2 text-[0.9375rem] text-ink focus:border-brand focus:outline-none"
                  />
                </div>
                <ConfirmSubmitButton
                  confirmText={`Deactivate ${user.email}? This ends their access for good.`}
                  className="text-xs font-semibold text-danger hover:underline"
                >
                  Deactivate account
                </ConfirmSubmitButton>
              </form>
            </section>
          )}

          {isSelf && (canSuspend || canDeactivate) ? (
            <p className="max-w-prose text-meta leading-relaxed text-stone">
              You cannot suspend or close your own account. Ask another administrator to do it.
            </p>
          ) : null}
        </div>
      )}

      {isAdmin ? (
        <p className="mt-12 border-t border-ink/15 pt-6 text-meta leading-relaxed text-stone">
          This is an administrator account. Role assignment and disabling are on its{" "}
          <Link href={`/admin/admins/${user.id}`} className="text-brand underline underline-offset-4">
            staff page
          </Link>
          .
        </p>
      ) : null}
    </div>
  );
}
