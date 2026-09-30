import type { Metadata } from "next";
import Link from "next/link";
import { listDesigns } from "@/lib/queries/admin";
import { deleteDesignAction } from "@/lib/admin-actions/designs";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Designs" };

export default async function AdminDesignsPage({
  searchParams
}: {
  searchParams: { q?: string; page?: string; error?: string };
}) {
  await requirePermission("products.view", "/admin/designs");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listDesigns(searchParams.q, page);

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Designs</h1>
        <Link href="/admin/designs/new" className="min-h-[42px] px-4 inline-flex items-center rounded-full bg-moss text-bone text-sm font-semibold">
          New design
        </Link>
      </div>
      <div className="mt-4"><AdminSearchForm action="/admin/designs" placeholder="Search designs..." defaultValue={searchParams.q} /></div>
      {searchParams.error && <div className="mt-4"><Alert tone="error">{searchParams.error}</Alert></div>}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-stone border-b border-ink/15">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Community</th>
              <th className="py-2 pr-4">Artisan</th>
              <th className="py-2 pr-4">Category</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id} className="border-b border-ink/15">
                <td className="py-3 pr-4 font-medium">{d.name}</td>
                <td className="py-3 pr-4 text-stone">{d.communityName}</td>
                <td className="py-3 pr-4 text-stone">{d.artisanName}</td>
                <td className="py-3 pr-4 text-stone">{d.category}</td>
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3 justify-end">
                    <Link href={`/admin/designs/${d.id}/edit`} className="text-xs font-semibold text-moss">Edit</Link>
                    <form action={deleteDesignAction}>
                      <input type="hidden" name="id" value={d.id} />
                      <ConfirmSubmitButton confirmText={`Delete ${d.name}? This can't be undone.`}>Delete</ConfirmSubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-stone">No designs found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} basePath="/admin/designs" searchParams={{ q: searchParams.q }} />
    </div>
  );
}
