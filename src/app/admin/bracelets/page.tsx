import type { Metadata } from "next";
import Link from "next/link";
import { listBracelets } from "@/lib/queries/admin";
import { deleteBraceletAction } from "@/lib/admin-actions/bracelets";
import { Badge } from "@/components/ui/Badge";
import { Swatch } from "@/components/ui/Swatch";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { formatUSD } from "@/lib/money";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Bracelets" };

export default async function AdminBraceletsPage({
  searchParams
}: {
  searchParams: { q?: string; page?: string; error?: string };
}) {
  await requirePermission("inventory.view", "/admin/bracelets");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listBracelets(searchParams.q, page);

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Bracelets</h1>
        <Link href="/admin/bracelets/new" className="min-h-[42px] px-4 inline-flex items-center rounded-full bg-moss text-bone text-sm font-semibold">
          New bracelet
        </Link>
      </div>
      <div className="mt-4"><AdminSearchForm action="/admin/bracelets" placeholder="Search by code or design..." defaultValue={searchParams.q} /></div>
      {searchParams.error && <div className="mt-4"><Alert tone="error">{searchParams.error}</Alert></div>}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-stone border-b border-ink/15">
              <th className="py-2 pr-4">Code</th>
              <th className="py-2 pr-4">Design</th>
              <th className="py-2 pr-4">Artisan</th>
              <th className="py-2 pr-4">Edition</th>
              <th className="py-2 pr-4">Price</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-b border-ink/15">
                <td className="py-3 pr-4">
                  <Link href={`/bracelet/${b.code}`} className="flex items-center gap-2 font-medium hover:text-moss">
                    <Swatch colors={b.designColors} size={24} />
                    {b.code}
                  </Link>
                </td>
                <td className="py-3 pr-4">{b.designName}</td>
                <td className="py-3 pr-4 text-stone">{b.artisanName}</td>
                <td className="py-3 pr-4 text-stone">{b.editionNumber}/{b.editionSize}</td>
                <td className="py-3 pr-4">{formatUSD(b.priceUSD)}</td>
                <td className="py-3 pr-4">
                  <Badge tone={b.status === "ACTIVATED" ? "green" : b.status === "SOLD" ? "blue" : "muted"}>{b.status}</Badge>
                </td>
                <td className="py-3 pr-4">
                  <div className="flex items-center gap-3 justify-end">
                    <Link href={`/admin/bracelets/${b.id}/edit`} className="text-xs font-semibold text-moss">Edit</Link>
                    <form action={deleteBraceletAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <ConfirmSubmitButton confirmText={`Delete ${b.code}? This can't be undone.`}>Delete</ConfirmSubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-stone">No bracelets found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} basePath="/admin/bracelets" searchParams={{ q: searchParams.q }} />
    </div>
  );
}
