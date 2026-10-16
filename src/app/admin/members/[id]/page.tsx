import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MEMBER_ROLE_LABELS, getMember } from "@/lib/admin/members";
import { actorCan, requirePermission } from "@/lib/admin/actor";
import {
  removeMemberAction,
  setMemberConsentAction,
  setMemberRoleAction
} from "@/lib/admin-actions/members";
import { AdminPageHeader } from "@/components/admin/AdminChrome";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Member" };

/**
 * One member.
 *
 * Consent gets the top of the screen and gets its own explanation, because it is
 * the only part of this record that is a claim about the person rather than a
 * fact about the community. Everything else — the role, the note, when they
 * joined — is the community's account of them. Consent is theirs, and the screen
 * says plainly what it currently permits: their name is on the community's public
 * page, or it is nowhere.
 *
 * The consent control is a single action that says what it will do, rather than a
 * checkbox whose meaning depends on what is already saved.
 */
export default async function AdminMemberPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { notice?: string; error?: string };
}) {
  const actor = await requirePermission("members.view", `/admin/members/${params.id}`);
  const canManage = actorCan(actor, "members.manage");
  const member = await getMember(params.id);

  if (!member) notFound();

  const role = MEMBER_ROLE_LABELS.find((r) => r.key === member.role);

  return (
    <div className="mx-auto max-w-3xl">
      <AdminPageHeader
        title={member.name}
        description={`${role?.label ?? member.role} · ${member.communityName}`}
        actions={
          canManage ? (
            <>
              <Link
                href={`/admin/members/${member.id}/edit`}
                className="min-h-[42px] rounded-[3px] border border-ink/25 px-4 py-2.5 text-[0.875rem] text-ink transition-colors hover:border-ink"
              >
                Edit details
              </Link>
              <form action={removeMemberAction}>
                <input type="hidden" name="id" value={member.id} />
                <input type="hidden" name="name" value={member.name} />
                <ConfirmSubmitButton
                  confirmText={`Remove ${member.name}? Their name, email and note are deleted from the record. This cannot be undone.`}
                >
                  Remove
                </ConfirmSubmitButton>
              </form>
            </>
          ) : undefined
        }
      />

      {searchParams.error && (
        <div className="mt-6">
          <Alert tone="error">{searchParams.error}</Alert>
        </div>
      )}
      {searchParams.notice && (
        <div className="mt-6">
          <Alert tone="success">{searchParams.notice}</Alert>
        </div>
      )}

      {/* Consent, first, because it is the part of this record that belongs to
          the person rather than to the community. */}
      <section className="mt-8 border border-ink/15 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-ink">Consent to be named</h2>
            <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
              {member.consentGiven ? (
                <>
                  {member.name} has agreed to be named on the public page for{" "}
                  {member.communityName}, and their note is published there with it.
                </>
              ) : (
                <>
                  {member.name} is recorded as a member of {member.communityName} but has not
                  agreed to be named. Nothing about them — not their name, not their note — is
                  published anywhere on the site.
                </>
              )}
            </p>
          </div>
          <Badge tone={member.consentGiven ? "brand" : "ink"} className="flex-none">
            {member.consentGiven ? "Named publicly" : "Not published"}
          </Badge>
        </div>

        {canManage && (
          <form action={setMemberConsentAction} className="mt-5 border-t border-line pt-4">
            <input type="hidden" name="id" value={member.id} />
            <input type="hidden" name="consent" value={member.consentGiven ? "off" : "on"} />
            <button
              type="submit"
              className="min-h-[42px] rounded-[3px] border border-ink/25 px-4 text-[0.875rem] text-ink transition-colors hover:border-ink"
            >
              {member.consentGiven
                ? "Withdraw consent"
                : "Record consent to be named"}
            </button>
            <p className="mt-2.5 text-meta text-stone">
              {member.consentGiven
                ? "Withdrawing takes their name off the site immediately. The record of the community's relationship with them stays."
                : "Only record this once you have asked them. It is written to the audit log with your name against it."}
            </p>
          </form>
        )}
      </section>

      <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
        <div>
          <dt className="font-mono text-label uppercase tracking-wider text-stone">Email</dt>
          <dd className="mt-1.5 text-[0.9375rem] text-ink">{member.email}</dd>
          <dd className="mt-1 text-meta text-stone">Never published.</dd>
        </div>

        <div>
          <dt className="font-mono text-label uppercase tracking-wider text-stone">Community</dt>
          <dd className="mt-1.5 text-[0.9375rem] text-ink">{member.communityName}</dd>
        </div>

        <div>
          <dt className="font-mono text-label uppercase tracking-wider text-stone">Role</dt>
          <dd className="mt-1.5 text-[0.9375rem] text-ink">
            {role?.label ?? member.role}
            {role && <span className="mt-1 block text-meta text-stone">{role.blurb}</span>}
          </dd>
          {canManage && (
            <form action={setMemberRoleAction} className="mt-3">
              <input type="hidden" name="id" value={member.id} />
              <select
                name="role"
                defaultValue={member.role}
                aria-label="Change role"
                className="min-h-[40px] rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-[0.875rem] text-ink focus:border-brand focus:outline-none"
              >
                {MEMBER_ROLE_LABELS.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="ml-2 min-h-[40px] border border-ink/25 px-3 font-mono text-label uppercase tracking-wider text-ink transition-colors hover:border-ink"
              >
                Set
              </button>
            </form>
          )}
        </div>

        <div>
          <dt className="font-mono text-label uppercase tracking-wider text-stone">Joined</dt>
          <dd className="mt-1.5 text-[0.9375rem] text-ink">
            {member.joinedAt ? formatDate(member.joinedAt) : "Not recorded"}
          </dd>
        </div>

        {member.userId && (
          <div>
            <dt className="font-mono text-label uppercase tracking-wider text-stone">Account</dt>
            <dd className="mt-1.5 text-[0.9375rem] text-ink">
              <Link
                href={`/admin/users/${member.userId}`}
                className="underline underline-offset-4 hover:text-brand"
              >
                This person has an account
              </Link>
            </dd>
          </div>
        )}

        <div className="sm:col-span-2">
          <dt className="font-mono text-label uppercase tracking-wider text-stone">Note</dt>
          <dd className="mt-1.5 max-w-prose text-[0.9375rem] leading-relaxed text-ink">
            {member.bio || "No note recorded."}
          </dd>
        </div>
      </dl>
    </div>
  );
}
