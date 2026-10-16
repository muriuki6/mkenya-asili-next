import type { Metadata } from "next";
import Link from "next/link";
import { MEMBER_ROLE_LABELS, listMembers } from "@/lib/admin/members";
import { actorCan, requirePermission } from "@/lib/admin/actor";
import {
  removeMemberAction,
  setMemberConsentAction,
  setMemberRoleAction
} from "@/lib/admin-actions/members";
import { getCommunityOptions } from "@/lib/queries/admin";
import { AdminPageHeader } from "@/components/admin/AdminChrome";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Members" };

/**
 * The people within communities.
 *
 * Consent is the organising fact of this screen, not a column. A member record
 * says a community works with a named person; only some of those people have
 * agreed to be named on the site, and nothing public reads a member without that
 * agreement — see `listConsentedMembers`, where the filter is in the function's
 * name because there is no parameter that could lift it. So the screen leads with
 * what is consented and what is not, and the two numbers are always both visible:
 * a count of consenting members on its own would read as the size of the
 * community, which it is not.
 *
 * Everything is a real form submission and every filter is a URL, so consent can
 * be withdrawn and a member removed without JavaScript. Withdrawing consent is a
 * one-click action here because it is reversible and does not destroy anything;
 * removing the record is not, so it goes through a confirmation that names the
 * person.
 */
export default async function AdminMembersPage({
  searchParams
}: {
  searchParams: {
    community?: string;
    consent?: string;
    q?: string;
    page?: string;
    notice?: string;
    error?: string;
  };
}) {
  const actor = await requirePermission("members.view", "/admin/members");
  const canManage = actorCan(actor, "members.manage");

  const communityId = searchParams.community || undefined;
  const consent = searchParams.consent === "given" || searchParams.consent === "withheld"
    ? searchParams.consent
    : undefined;

  const [{ rows, counts, totalPages, page, filteredTotal }, communities] = await Promise.all([
    listMembers({
      communityId,
      consent,
      search: searchParams.q?.trim() || undefined,
      page: Number(searchParams.page ?? "1") || 1
    }),
    getCommunityOptions()
  ]);

  const filtered = Boolean(communityId || consent || searchParams.q);
  const communityName = communities.find((c) => c.id === communityId)?.name;

  const filterHref = (params: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ community: communityId, consent, q: searchParams.q, ...params })) {
      if (value) next.set(key, value);
    }
    const qs = next.toString();
    return qs ? `/admin/members?${qs}` : "/admin/members";
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <AdminPageHeader
        title="Members"
        description="The people each community works with. A member is a real-world relationship rather than an account, so most of them have never registered here."
        actions={
          canManage ? (
            <Link
              href={communityId ? `/admin/members/new?community=${communityId}` : "/admin/members/new"}
              className="min-h-[42px] rounded-[3px] bg-ink px-5 py-2.5 text-[0.875rem] font-medium text-bone transition-opacity hover:opacity-90"
            >
              Add member
            </Link>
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

      {/* Both numbers, always. A community's size and its publishable size are
          different facts and the screen shows each where it cannot be mistaken
          for the other. */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link href={filterHref({ consent: undefined, community: undefined, q: undefined, page: undefined })}>
          <Badge tone={filtered ? "quiet" : "brand"}>All {counts.total}</Badge>
        </Link>
        <Link href={filterHref({ consent: "given" })}>
          <Badge tone={consent === "given" ? "brand" : "quiet"}>
            Consented {counts.given}
          </Badge>
        </Link>
        <Link href={filterHref({ consent: "withheld" })}>
          <Badge tone={consent === "withheld" ? "ink" : "quiet"}>
            Not consented {counts.withheld}
          </Badge>
        </Link>
        {counts.linked > 0 && <Badge tone="quiet">{counts.linked} with an account</Badge>}
      </div>

      <form method="get" action="/admin/members" className="mt-5 flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1">
          <label
            htmlFor="q"
            className="mb-1.5 block font-mono text-label uppercase tracking-wider text-stone"
          >
            Search
          </label>
          <input
            id="q"
            name="q"
            defaultValue={searchParams.q}
            placeholder="Name or email"
            className="min-h-[46px] w-full rounded-[3px] border border-ink/20 bg-bone px-3.5 py-2 text-[0.9375rem] text-ink placeholder:text-stone focus:border-brand focus:outline-none"
          />
        </div>
        <div className="min-w-[12rem]">
          <label
            htmlFor="community"
            className="mb-1.5 block font-mono text-label uppercase tracking-wider text-stone"
          >
            Community
          </label>
          <select
            id="community"
            name="community"
            defaultValue={communityId ?? ""}
            className="min-h-[46px] w-full rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-[0.9375rem] text-ink focus:border-brand focus:outline-none"
          >
            <option value="">Every community</option>
            {communities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {consent && <input type="hidden" name="consent" value={consent} />}
        <button
          type="submit"
          className="min-h-[46px] rounded-[3px] border border-ink/25 px-5 font-mono text-label uppercase tracking-wider text-ink transition-colors hover:border-ink/60"
        >
          Filter
        </button>
        {filtered && (
          <Link
            href="/admin/members"
            className="min-h-[46px] py-3 text-[0.875rem] text-stone underline underline-offset-4 hover:text-ink"
          >
            Clear
          </Link>
        )}
      </form>

      {communityName && (
        <p className="mt-4 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-stone">
          Showing members of {communityName}
        </p>
      )}

      {/* The badges above are the size of the community. This is the size of the
          answer, which is a different number whenever anything is filtered. */}
      {filtered && rows.length > 0 && (
        <p className="mt-2 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-stone">
          {filteredTotal} matching {filteredTotal === 1 ? "member" : "members"}
        </p>
      )}

      {rows.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={filtered ? "No members match this filter" : "No members recorded yet"}
            body={
              filtered
                ? "Try a different community, or clear the search."
                : "Members are people a community works with — a leader, an elder, the maker's family. They are recorded here whether or not they have an account on the site."
            }
          />
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[54rem] border-collapse text-left">
            <thead>
              <tr className="border-b border-ink/15">
                <th scope="col" className="pb-3 pr-4 font-mono text-label uppercase tracking-wider text-stone">Member</th>
                <th scope="col" className="pb-3 pr-4 font-mono text-label uppercase tracking-wider text-stone">Community</th>
                <th scope="col" className="pb-3 pr-4 font-mono text-label uppercase tracking-wider text-stone">Role</th>
                <th scope="col" className="pb-3 pr-4 font-mono text-label uppercase tracking-wider text-stone">Consent</th>
                <th scope="col" className="pb-3 pr-4 font-mono text-label uppercase tracking-wider text-stone">Joined</th>
                <th scope="col" className="pb-3 font-mono text-label uppercase tracking-wider text-stone">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-b border-line align-top">
                  <td className="py-4 pr-4">
                    <Link
                      href={`/admin/members/${m.id}`}
                      className="font-display text-[1.0625rem] text-ink underline-offset-4 hover:underline"
                    >
                      {m.name}
                    </Link>
                    <p className="mt-0.5 text-[0.8125rem] text-stone">{m.email}</p>
                    {m.userId && (
                      <p className="mt-1 font-mono text-[0.5625rem] uppercase tracking-[0.12em] text-stone">
                        Has an account
                      </p>
                    )}
                  </td>
                  <td className="py-4 pr-4 text-[0.9375rem] text-stone">{m.communityName}</td>
                  <td className="py-4 pr-4">
                    {canManage ? (
                      <form
                        action={setMemberRoleAction}
                        className="inline-flex items-center gap-2"
                      >
                        <input type="hidden" name="id" value={m.id} />
                        <select
                          name="role"
                          defaultValue={m.role}
                          aria-label={`Role for ${m.name}`}
                          className="min-h-[34px] rounded-[3px] border border-ink/20 bg-bone px-2 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-ink focus:border-brand focus:outline-none"
                        >
                          {MEMBER_ROLE_LABELS.map((r) => (
                            <option key={r.key} value={r.key}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        {/* A bare <select> does not submit on change, so the
                            change needs a button or it is silently lost. */}
                        <button
                          type="submit"
                          className="font-mono text-[0.6875rem] uppercase tracking-[0.1em] text-brand underline underline-offset-2 hover:text-brand-deep"
                        >
                          Set
                        </button>
                      </form>
                    ) : (
                      <Badge tone="quiet">
                        {MEMBER_ROLE_LABELS.find((r) => r.key === m.role)?.label ?? m.role}
                      </Badge>
                    )}
                  </td>
                  <td className="py-4 pr-4">
                    <Badge tone={m.consentGiven ? "brand" : "ink"}>
                      {m.consentGiven ? "Named publicly" : "Not published"}
                    </Badge>
                  </td>
                  <td className="py-4 pr-4 text-[0.875rem] text-stone">
                    {m.joinedAt ? formatDate(m.joinedAt) : "—"}
                  </td>
                  <td className="py-4">
                    {canManage && (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <form action={setMemberConsentAction}>
                          <input type="hidden" name="id" value={m.id} />
                          <input type="hidden" name="consent" value={m.consentGiven ? "off" : "on"} />
                          <button
                            type="submit"
                            className="min-h-[34px] border border-ink/20 px-2.5 font-mono text-[0.5625rem] uppercase tracking-[0.12em] text-stone transition-colors hover:border-ink hover:text-ink"
                          >
                            {m.consentGiven ? "Withdraw consent" : "Record consent"}
                          </button>
                        </form>
                        <Link
                          href={`/admin/members/${m.id}/edit`}
                          className="min-h-[34px] border border-ink/20 px-2.5 py-1.5 font-mono text-[0.5625rem] uppercase tracking-[0.12em] text-stone transition-colors hover:border-ink hover:text-ink"
                        >
                          Edit
                        </Link>
                        <form action={removeMemberAction}>
                          <input type="hidden" name="id" value={m.id} />
                          <input type="hidden" name="name" value={m.name} />
                          <ConfirmSubmitButton
                            confirmText={`Remove ${m.name}? Their name, email and note are deleted from the record. This cannot be undone.`}
                          >
                            Remove
                          </ConfirmSubmitButton>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/members"
        searchParams={{
          community: communityId,
          consent,
          q: searchParams.q
        }}
      />
    </div>
  );
}
