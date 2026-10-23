import type { Metadata } from "next";
import { UserAvatar } from "@/components/ui/UserAvatar";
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
import { FilterBar, FilterSelect } from "@/components/admin/FilterBar";
import { AdminIcon } from "@/components/admin/AdminIcon";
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
              className="admin-btn !min-h-[3rem]"
            >
              <span aria-hidden="true" className="text-lg leading-none">+</span> Add member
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
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        {[
          { label: "All", n: counts.total, on: !consent && !communityId && !searchParams.q, href: filterHref({ consent: undefined, community: undefined, q: undefined, page: undefined }) },
          { label: "Consented", n: counts.given, on: consent === "given", href: filterHref({ consent: "given", page: undefined }) },
          { label: "Not consented", n: counts.withheld, on: consent === "withheld", href: filterHref({ consent: "withheld", page: undefined }) }
        ].map((t) => (
          <Link key={t.label} href={t.href} aria-current={t.on ? "true" : undefined} className={`admin-pill ${t.on ? "is-on" : ""}`}>
            {t.label} <span className="tabular-nums">{t.n}</span>
          </Link>
        ))}
        {counts.linked > 0 && <span className="admin-pill is-quiet">{counts.linked} with an account</span>}
      </div>

      <div className="mt-5">
        <FilterBar action="/admin/members" q={searchParams.q} placeholder="Search members…">
          <FilterSelect
            name="community"
            label="Community"
            value={communityId}
            options={[{ value: "", label: "Every community" }, ...communities.map((c) => ({ value: c.id, label: c.name }))]}
          />
          {consent && <input type="hidden" name="consent" value={consent} />}
          {filtered && (
            <Link href="/admin/members" className="px-2 text-[0.9rem] font-medium text-brand underline underline-offset-4">
              Clear
            </Link>
          )}
        </FilterBar>
      </div>

      {communityName && (
        <p className="mt-4 text-[0.85rem] text-ink/60">
          Showing members of {communityName}
        </p>
      )}

      {/* The badges above are the size of the community. This is the size of the
          answer, which is a different number whenever anything is filtered. */}
      {filtered && rows.length > 0 && (
        <p className="mt-2 text-[0.85rem] text-ink/60">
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
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[54rem] border-collapse text-left">
            <thead>
              <tr>
                <th scope="col" className="px-4 py-4 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-ink/55">Member</th>
                <th scope="col" className="px-4 py-4 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-ink/55">Community</th>
                <th scope="col" className="px-4 py-4 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-ink/55">Role</th>
                <th scope="col" className="px-4 py-4 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-ink/55">Consent</th>
                <th scope="col" className="px-4 py-4 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-ink/55">Joined</th>
                <th scope="col" className="px-4 py-4">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-t border-[rgb(240_230_226)] align-middle">
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3.5">
                      <UserAvatar name={m.name} initialsOf={2} className="h-11 w-11 ring-2 ring-white shadow-sm" initialsClassName="text-[0.7rem]" />
                      <div className="min-w-0">
                        <Link
                          href={`/admin/members/${m.id}`}
                          className="text-[0.95rem] font-bold text-ink underline-offset-4 hover:text-brand hover:underline"
                        >
                          {m.name}
                        </Link>
                        <p className="mt-0.5 text-[0.8125rem] text-ink/55">{m.email}</p>
                        {m.userId && (
                          <p className="mt-1 text-[0.65rem] font-semibold uppercase tracking-[0.1em] text-brand">
                            Has an account
                          </p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-[0.9rem] text-ink/80">{m.communityName}</td>
                  <td className="px-4 py-4">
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
                          className="min-h-[34px] rounded-lg border border-[rgb(236_221_215)] bg-white px-2 py-1 text-[0.8rem] text-ink focus:border-brand focus:outline-none"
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
                          className="text-[0.75rem] font-semibold text-brand underline underline-offset-2 hover:text-brand-deep"
                        >
                          Set
                        </button>
                      </form>
                    ) : (
                      <span className="text-[0.9rem] text-ink/80">
                        {MEMBER_ROLE_LABELS.find((r) => r.key === m.role)?.label ?? m.role}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <span className={m.consentGiven ? "admin-chip is-good" : "admin-chip is-bad"} title={m.consentGiven ? "Named publicly" : "Not published"}>
                      {m.consentGiven ? "Consented" : "Not consented"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-[0.875rem] text-ink/75">
                    {m.joinedAt ? formatDate(m.joinedAt) : "—"}
                  </td>
                  <td className="px-4 py-4 text-right">
                    {canManage && (
                      <details className="admin-more relative inline-block text-left">
                        <summary aria-label={`Actions for ${m.name}`} className="grid h-9 w-9 cursor-pointer list-none place-items-center rounded-full text-lg leading-none text-ink/70 hover:bg-brand/10 hover:text-brand">
                          ···
                        </summary>
                        <div className="absolute right-0 z-20 mt-1 w-52 rounded-2xl bg-white p-2 shadow-[0_28px_60px_-24px_rgb(60_20_20/0.45)] ring-1 ring-ink/10">
                          <form action={setMemberConsentAction}>
                            <input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="consent" value={m.consentGiven ? "off" : "on"} />
                            <button type="submit" className="w-full rounded-xl px-3 py-2 text-left text-[0.875rem] text-ink/85 hover:bg-brand/10 hover:text-brand">
                              {m.consentGiven ? "Withdraw consent" : "Record consent"}
                            </button>
                          </form>
                          <Link href={`/admin/members/${m.id}/edit`} className="block rounded-xl px-3 py-2 text-[0.875rem] text-ink/85 hover:bg-brand/10 hover:text-brand">
                            Edit
                          </Link>
                          <form action={removeMemberAction} className="px-3 py-2">
                            <input type="hidden" name="id" value={m.id} />
                            <input type="hidden" name="name" value={m.name} />
                            <ConfirmSubmitButton
                              confirmText={`Remove ${m.name}? Their name, email and note are deleted from the record. This cannot be undone.`}
                            >
                              Remove
                            </ConfirmSubmitButton>
                          </form>
                        </div>
                      </details>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows.length > 0 && (
        <p className="mt-5 text-[0.85rem] text-ink/60">
          Showing {(page - 1) * 20 + 1}–{(page - 1) * 20 + rows.length} of {filteredTotal} {filteredTotal === 1 ? "member" : "members"}
        </p>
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
