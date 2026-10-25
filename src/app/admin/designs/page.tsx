import type { Metadata } from "next";
import Link from "next/link";
import { listDesigns } from "@/lib/queries/admin";
import { deleteDesignAction } from "@/lib/admin-actions/designs";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductImage } from "@/components/ui/ProductImage";
import { getPrimaryImageIdsByDesignIds } from "@/lib/queries/design-images";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { requirePermission } from "@/lib/admin/actor";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Designs" };

export default async function AdminDesignsPage({ searchParams }: { searchParams: { q?: string; page?: string; error?: string } }) {
  await requirePermission("products.view", "/admin/designs");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listDesigns(searchParams.q, page);
  const photos = await getPrimaryImageIdsByDesignIds(rows.map((d) => d.id));

  return <div className="admin-catalogue mx-auto max-w-[1440px]">
    <header className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/15 pb-6">
      <div><p className="eyebrow">Shop · Catalogue</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Designs</h1><p className="mt-2 max-w-prose text-sm text-stone">The colourways, craft traditions and maker communities behind the pieces.</p></div>
      <Link href="/admin/designs/new" className="admin-btn">＋ New design</Link>
    </header>
    <div className="my-5 flex flex-wrap items-center justify-between gap-3"><AdminSearchForm action="/admin/designs" placeholder="Search designs..." defaultValue={searchParams.q} /><span className="font-mono text-[.62rem] uppercase tracking-[.14em] text-stone">{rows.length} shown · page {page}</span></div>
    {searchParams.error && <div className="mb-5"><Alert tone="error">{searchParams.error}</Alert></div>}
    {rows.length === 0 ? <EmptyState title={searchParams.q ? "No designs match that search" : "No designs yet"} body={searchParams.q ? "Try a different design or community name." : "Create the first design to begin a catalogue of documented colourways."} /> :
      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">{rows.map((d) => <article key={d.id} className="admin-design-card group admin-card admin-card-lift overflow-hidden">
        <Link href={`/admin/designs/${d.id}/edit`} className="admin-design-art relative flex min-h-52 items-center justify-between overflow-hidden px-7 py-6 sm:min-h-60" aria-label={`Edit ${d.name}`}>
          <span className="relative z-10 max-w-[48%]"><span className="block font-mono text-[.6rem] uppercase tracking-[.2em] text-brand-tint/75">{d.category}</span><span className="mt-3 block font-display text-2xl leading-tight text-bone">{d.name}</span><span className="mt-2 block text-xs text-bone/65">{d.communityName}</span></span>
          <ProductImage imageId={photos.get(d.id)?.id} alt={`${d.name} design`} placeholderSize="md" className="relative z-10 h-32 w-36 shrink-0 rounded" />
        </Link>
        <div className="p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-display text-lg">{d.artisanName}</p><p className="mt-1 text-xs text-stone">Maker · {d.communityName}</p></div><span className={`mt-1 inline-flex items-center gap-1.5 text-[.68rem] ${d.stock <= d.lowStockThreshold ? "text-brand-deep" : "text-success"}`}><i className={`h-1.5 w-1.5 rounded-full not-italic ${d.stock <= d.lowStockThreshold ? "bg-brand-deep" : "bg-success"}`} />{d.stock} in stock</span></div>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3"><span className="font-mono text-xs text-stone">{d.priceUSD === null ? "No pieces available" : `From ${formatUSD(d.priceUSD)} · ${formatKes(usdToKes(d.priceUSD))}`}</span><div className="flex items-center gap-3"><Link href={`/admin/designs/${d.id}/edit#photos`} className="text-xs font-medium text-brand underline underline-offset-4">Photos{photos.has(d.id) ? "" : " · No photo"}</Link><Link href={`/admin/designs/${d.id}/edit`} className="text-xs font-medium text-brand underline underline-offset-4">Edit</Link><form action={deleteDesignAction}><input type="hidden" name="id" value={d.id}/><ConfirmSubmitButton confirmText={`Delete ${d.name}? This can't be undone.`}>Delete</ConfirmSubmitButton></form></div></div>
        </div>
      </article>)}</div>}
    <Pagination page={page} totalPages={totalPages} basePath="/admin/designs" searchParams={{ q: searchParams.q }} />
  </div>;
}
