import type { Metadata } from "next";
import Link from "next/link";
import { listCommunities } from "@/lib/queries/admin";
import { deleteCommunityAction } from "@/lib/admin-actions/communities";
import { Badge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Communities" };

export default async function AdminCommunitiesPage({
  searchParams
}: {
  searchParams: { q?: string; page?: string; error?: string };
}) {
  await requirePermission("communities.view", "/admin/communities");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listCommunities(searchParams.q, page);

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Communities</h1>
        <Link href="/admin/communities/new" className="min-h-[42px] px-4 inline-flex items-center rounded-full bg-moss text-bone text-sm font-semibold">
          New community
        </Link>
      </div>

      <div className="mt-4">
        <AdminSearchForm action="/admin/communities" placeholder="Search communities..." defaultValue={searchParams.q} />
      </div>

      {searchParams.error && <div className="mt-4"><Alert tone="error">{searchParams.error}</Alert></div>}

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-stone border-b border-ink/15">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">County</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-ink/15">
                <td className="py-3 pr-4 font-medium">{c.name}</td>
                <td className="py-3 pr-4 text-stone">{c.county}</td>
                <td className="py-3 pr-4">
                  <Badge tone={c.status === "ACTIVE" ? "green" : "gold"}>{c.status}</Badge>
                </td>
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3 justify-end">
                    <Link href={`/admin/communities/${c.id}/edit`} className="text-xs font-semibold text-moss">
                      Edit
                    </Link>
                    <form action={deleteCommunityAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <ConfirmSubmitButton confirmText={`Delete ${c.name}? This can't be undone.`}>
                        Delete
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={4} className="py-8 text-center text-stone">No communities found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} basePath="/admin/communities" searchParams={{ q: searchParams.q }} />
    </div>
  );
}
