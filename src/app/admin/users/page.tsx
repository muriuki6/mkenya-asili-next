import { parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { listUsers } from "@/lib/queries/admin";
import { Chip } from "@/components/ui/SectionHeader";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/money";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import { requirePermission, actorCan } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Users" };

const ROLE_TONE = { ADMIN: "danger", ARTISAN: "brand", CUSTOMER: "neutral" } as const;

/**
 * How a lifecycle state is shown.
 *
 * `status` is a real column and can be null on rows written before the column
 * existed, so `?? "ACTIVE"` is a deliberate reading of "no state recorded" as
 * active rather than a way of hiding a problem. A null status means the account
 * predates the field; it does not mean suspended.
 */
const STATUS_TONE = {
  ACTIVE: "brand",
  SUSPENDED: "ink",
  DEACTIVATED: "danger"
} as const;

function statusLabel(status: string | null) {
  return (status ?? "ACTIVE").replace(/_/g, " ").toLowerCase();
}

export default async function AdminUsersPage({
  searchParams
}: {
  searchParams: { q?: string; page?: string; status?: string };
}) {
  const actor = await requirePermission("users.view", "/admin/users");
  const page = parsePage(searchParams.page);
  const { rows, totalPages } = await listUsers(searchParams.q, page);

  // Which lifecycle buttons the row may offer. Decided from the actor, used only
  // to render: the actions behind them re-check the same permissions, so a
  // caller who reaches this by guessing a URL gets a refusal, not a write.
  const canSeeLifecycle = actorCan(actor, [
    "users.suspend",
    "users.deactivate",
    "users.verify",
    "admins.disable"
  ]);

  return (
    <div>
      <div className="border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">Users</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Every account, with its current state. Verification, suspension and closure are set from
          the account&apos;s own page and are recorded in the audit log with a reason.
        </p>
      </div>

      <div className="mt-6">
        <AdminSearchForm
          action="/admin/users"
          placeholder="Search by name or email"
          defaultValue={searchParams.q}
        />
      </div>

      {rows.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={searchParams.q ? "No users match that search" : "No users yet"}
            body={
              searchParams.q
                ? "Try a different name or email."
                : "Users appear here once they register."
            }
          />
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {rows.map((u) => (
            <li key={u.id} className="admin-row">
              <div className="flex min-w-0 items-center gap-3.5">
                <UserAvatar name={u.name} src={u.avatarSrc} initialsOf={2} className="h-11 w-11" initialsClassName="text-[0.75rem]" />
                <div className="min-w-0">
                  <Link
                    href={`/admin/users/${u.id}`}
                    className="block truncate text-[0.9375rem] font-medium text-ink underline-offset-4 hover:underline"
                  >
                    {u.name}
                  </Link>
                  <p className="mt-0.5 truncate text-[0.8125rem] text-stone">{u.email}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {u.disabledAt ? (
                  <Chip tone="danger">admin disabled</Chip>
                ) : (
                  <Chip tone={STATUS_TONE[(u.status ?? "ACTIVE") as keyof typeof STATUS_TONE] ?? "neutral"}>
                    {statusLabel(u.status)}
                  </Chip>
                )}
                {u.isVerified ? <Chip tone="brand">verified</Chip> : null}
                <span className="font-mono text-label uppercase tracking-wider text-stone">
                  Joined {formatDate(u.createdAt)}
                </span>
                <Chip tone={ROLE_TONE[u.role as keyof typeof ROLE_TONE] ?? "neutral"}>{u.role}</Chip>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/users"
        searchParams={{ q: searchParams.q }}
      />

      <p className="mt-12 max-w-prose border-t border-ink/15 pt-6 text-meta leading-relaxed text-stone">
        Passwords are bcrypt-hashed and are never selected by any query on this screen. Changing
        someone&apos;s password happens through the{" "}
        <Link href="/forgot-password" className="text-brand underline underline-offset-4">
          reset flow
        </Link>
        , not from this console. {canSeeLifecycle ? "" : "Your role cannot change an account's state."}
      </p>
    </div>
  );
}
