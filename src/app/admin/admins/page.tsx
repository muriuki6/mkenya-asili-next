import type { Metadata } from "next";
import Link from "next/link";
import { listAdmins } from "@/lib/admin/user-management";
import { requirePermission, actorCan } from "@/lib/admin/actor";
import { Chip } from "@/components/ui/SectionHeader";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Staff" };

/**
 * Who administers the platform.
 *
 * Read-only. Every change to this list — creating an account, granting or
 * revoking a role, disabling someone — is a super-admin action performed from an
 * account's own staff page, so the list exists to answer "who currently holds
 * what", not to be edited in place.
 */
export default async function AdminStaffPage() {
  const actor = await requirePermission("admins.view", "/admin/admins");
  const rows = await listAdmins();
  const canCreate = actorCan(actor, "admins.create");

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-6">
        <div>
          <h1 className="text-title-sm text-ink">Staff</h1>
          <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
            Administrators and the roles they hold. Authority comes from a recorded role assignment
            rather than a flag on the account, so an account with no roles here can reach nothing.
          </p>
        </div>
        {canCreate ? (
          <Link
            href="/admin/admins/new"
            className="rounded-[3px] bg-ink px-4 py-2 font-mono text-label uppercase tracking-wider text-bone transition-opacity hover:opacity-90"
          >
            New administrator
          </Link>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No administrators yet"
            body="An account with role ADMIN and no assignment cannot reach the admin area, so someone has to grant the first one."
          />
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {rows.map((a) => (
            <li key={a.id} className="admin-row">
              <div className="flex min-w-0 items-start gap-3.5">
              <UserAvatar name={a.name} src={a.avatarSrc} initialsOf={2} className="h-11 w-11" initialsClassName="text-[0.75rem]" />
              <div className="min-w-0">
                <Link
                  href={`/admin/admins/${a.id}`}
                  className="block truncate text-[0.9375rem] font-medium text-ink underline-offset-4 hover:underline"
                >
                  {a.name}
                </Link>
                <p className="mt-0.5 text-[0.8125rem] text-stone">{a.email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {a.roles.length === 0 ? (
                    <Chip tone="ink">no roles &mdash; cannot sign in to admin</Chip>
                  ) : (
                    a.roles.map((r) => (
                      <Chip key={r.key} tone={r.key === "SUPER_ADMIN" ? "danger" : "neutral"}>
                        {r.label}
                      </Chip>
                    ))
                  )}
                </div>
              </div>
              </div>

              <div className="flex items-center gap-4">
                {a.disabledAt ? <Chip tone="danger">disabled</Chip> : null}
                <span className="font-mono text-label uppercase tracking-wider text-stone">
                  Since {formatDate(a.createdAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-12 max-w-prose border-t border-ink/15 pt-6 text-meta leading-relaxed text-stone">
        Disabling a colleague ends their sessions at once but keeps their name against everything
        they have done, which is the point: the audit trail must still read correctly after someone
        leaves.
      </p>
    </div>
  );
}
