import type { Metadata } from "next";
import Link from "next/link";
import { listArtisans } from "@/lib/queries/admin";
import { deleteArtisanAction } from "@/lib/admin-actions/artisans";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Artisans" };

export default async function AdminArtisansPage({
  searchParams
}: {
  searchParams: { q?: string; page?: string; error?: string };
}) {
  await requirePermission("artisans.view", "/admin/artisans");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listArtisans(searchParams.q, page);

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Artisans</h1>
        <Link href="/admin/artisans/new" className="min-h-[42px] px-4 inline-flex items-center rounded-full bg-moss text-bone text-sm font-semibold">
          New artisan
        </Link>
      </div>
      <div className="mt-4"><AdminSearchForm action="/admin/artisans" placeholder="Search artisans..." defaultValue={searchParams.q} /></div>
      {searchParams.error && <div className="mt-4"><Alert tone="error">{searchParams.error}</Alert></div>}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-stone border-b border-ink/15">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Community</th>
              <th className="py-2 pr-4">Specialisation</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-b border-ink/15">
                <td className="py-3 pr-4 font-medium">{a.name}</td>
                <td className="py-3 pr-4 text-stone">{a.communityName}</td>
                <td className="py-3 pr-4 text-stone">{a.specialization}</td>
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3 justify-end">
                    <Link href={`/admin/artisans/${a.id}/edit`} className="text-xs font-semibold text-moss">Edit</Link>
                    <form action={deleteArtisanAction}>
                      <input type="hidden" name="id" value={a.id} />
                      <ConfirmSubmitButton confirmText={`Delete ${a.name}? This can't be undone.`}>Delete</ConfirmSubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={4} className="py-8 text-center text-stone">No artisans found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} basePath="/admin/artisans" searchParams={{ q: searchParams.q }} />
    </div>
  );
}
