import type { Metadata } from "next";
import Link from "next/link";
import { listUsers } from "@/lib/queries/admin";
import { Chip } from "@/components/ui/SectionHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/money";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Users" };

const ROLE_TONE = { ADMIN: "clay", ARTISAN: "moss", CUSTOMER: "neutral" } as const;

export default async function AdminUsersPage({
  searchParams
}: {
  searchParams: { q?: string; page?: string };
}) {
  await requirePermission("users.view", "/admin/users");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listUsers(searchParams.q, page);

  return (
    <div>
      <div className="border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">Users</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Read-only. Roles and passwords are managed through registration and the artisan dashboard,
          not from this console.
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
            body={searchParams.q ? "Try a different name or email." : "Users appear here once they register."}
          />
        </div>
      ) : (
        <ul className="mt-10 border-t border-ink/15">
          {rows.map((u) => (
            <li
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-ink/15 py-5"
            >
              <div className="min-w-0">
                <p className="text-[0.9375rem] text-ink">{u.name}</p>
                <p className="mt-0.5 text-[0.8125rem] text-stone">{u.email}</p>
              </div>

              <div className="flex items-center gap-6">
                <span className="font-mono text-label uppercase tracking-wider text-stone-faint">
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
        Passwords are bcrypt-hashed and never displayed. If an account is locked out, the fix today
        is a password reset from the{" "}
        <Link href="/forgot-password" className="text-moss underline underline-offset-4">
          reset flow
        </Link>
        , not an edit from here.
      </p>
    </div>
  );
}
