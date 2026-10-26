import type { Metadata } from "next";
import Link from "next/link";
import { listBracelets } from "@/lib/queries/admin";
import { deleteBraceletAction } from "@/lib/admin-actions/bracelets";
import { Badge } from "@/components/ui/Badge";
import { Swatch } from "@/components/ui/Swatch";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { formatUSD, formatKes, usdToKes } from "@/lib/money";
import { requirePermission } from "@/lib/admin/actor";
<<<<<<< Updated upstream
import { getSiteUrl } from "@/lib/site-url";
=======
import NfcLinkCopy from "./NfcLinkCopy";
import { getRequestSiteOrigin } from "../site-origin";
>>>>>>> Stashed changes

export const metadata: Metadata = { title: "Admin · Pieces" };

export default async function AdminBraceletsPage({ searchParams }: { searchParams: { q?: string; page?: string; error?: string } }) {
  await requirePermission("inventory.view", "/admin/bracelets");
  const siteOrigin = getRequestSiteOrigin();
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listBracelets(searchParams.q, page);
  const siteUrl = getSiteUrl();
  return <div className="mx-auto max-w-[1440px]">
    <header className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/15 pb-6"><div><p className="eyebrow">Shop · One of a kind</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Pieces</h1><p className="mt-2 max-w-prose text-sm text-stone">Every bracelet is an individually numbered work, made by a named artisan and rooted in a community.</p></div><Link href="/admin/bracelets/new" className="admin-btn">＋ Add piece</Link></header>
    <div className="my-5 flex flex-wrap items-center justify-between gap-3"><AdminSearchForm action="/admin/bracelets" placeholder="Search by code or design..." defaultValue={searchParams.q}/><span className="font-mono text-[.62rem] uppercase tracking-[.14em] text-stone">Showing {rows.length} pieces</span></div>
    {searchParams.error && <div className="mb-5"><Alert tone="error">{searchParams.error}</Alert></div>}
    {rows.length === 0 ? <EmptyState title={searchParams.q ? "No pieces match that search" : "No pieces yet"} body={searchParams.q ? "Try another code or design name." : "Add a bracelet to make the first numbered piece available in the shop."}/> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{rows.map((b) => <article key={b.id} className="admin-piece-card group admin-card admin-card-lift overflow-hidden">
<<<<<<< Updated upstream
      <Link href={`/bracelet/${b.code}`} className="admin-piece-art relative flex h-52 items-center justify-center overflow-hidden" aria-label={`View piece ${b.code}`}><span className="absolute left-4 top-4 font-mono text-[.58rem] uppercase tracking-[.18em] text-bone/60">No. {String(b.editionNumber).padStart(2,"0")} / {b.editionSize}</span><Swatch colors={b.designColors} size={150} beads={36} label={`${b.designName} bead colourway`} className="relative z-10 drop-shadow-[0_14px_14px_rgb(0_0_0/0.3)] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3"/><span className="absolute -bottom-12 -right-3 font-display text-[12rem] leading-none text-bone/[.045]" aria-hidden="true">◌</span></Link>
      <div className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-mono text-[.65rem] uppercase tracking-wider text-stone">{b.code}</p><h2 className="mt-1 font-display text-xl leading-tight">{b.designName}</h2></div><Badge tone={b.status === "ACTIVATED" ? "brand" : b.status === "SOLD" ? "ink" : "quiet"}>{b.status.replace("_", " ")}</Badge></div><p className="mt-1 text-xs text-stone">Made by {b.artisanName}</p><div className="mt-3 border-t border-line pt-3"><p className="font-mono text-[.6rem] uppercase tracking-wider text-stone">NFC address</p><Link href={`/nfc/${encodeURIComponent(b.code)}`} className="mt-1 block break-all font-mono text-xs text-brand underline underline-offset-2 select-all">{siteUrl}/nfc/{b.code}</Link></div><div className="mt-4 flex items-center justify-between border-t border-line pt-3"><span className="font-mono text-sm">{formatUSD(b.priceUSD)} <span className="text-[.65rem] text-stone">· {formatKes(usdToKes(b.priceUSD))}</span></span><div className="flex items-center gap-3"><Link href={`/admin/bracelets/${b.id}/edit`} className="text-xs font-medium text-brand underline underline-offset-4">Edit</Link><form action={deleteBraceletAction}><input type="hidden" name="id" value={b.id}/><ConfirmSubmitButton confirmText={`Delete ${b.code}? This can't be undone.`}>Delete</ConfirmSubmitButton></form></div></div></div>
=======
      <Link href={`/bracelet/${b.code}`} className="admin-piece-art relative block h-52 overflow-hidden" aria-label={`View piece ${b.code}`}><ProductImage imageId={photos.get(b.designId)?.id} alt={`${b.designName} design`} size="thumb" placeholderSize="md" className="h-full w-full"/><span className="absolute left-4 top-4 font-mono text-[.58rem] uppercase tracking-[.18em] text-ink">No. {String(b.editionNumber).padStart(2,"0")} / {b.editionSize}</span></Link>
      <div className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-mono text-[.65rem] uppercase tracking-wider text-stone">{b.code}</p><h2 className="mt-1 font-display text-xl leading-tight">{b.designName}</h2></div><Badge tone={b.status === "ACTIVATED" ? "brand" : b.status === "SOLD" ? "ink" : "quiet"}>{b.status.replace("_", " ")}</Badge></div><p className="mt-1 text-xs text-stone">Made by {b.artisanName}</p><p className="mt-1 text-xs text-stone">Photos are shared by all pieces of this design.</p><div className="mt-4 flex items-center justify-between border-t border-line pt-3"><span className="font-mono text-sm">{formatUSD(b.priceUSD)} <span className="text-[.65rem] text-stone">· {formatKes(usdToKes(b.priceUSD))}</span></span><div className="flex items-center gap-3"><Link href={`/admin/designs/${b.designId}/edit#photos`} className="text-xs font-medium text-brand underline underline-offset-4">Photos{photos.has(b.designId) ? "" : " · No photo"}</Link><Link href={`/admin/bracelets/${b.id}/edit`} className="text-xs font-medium text-brand underline underline-offset-4">Edit passport</Link><form action={deleteBraceletAction}><input type="hidden" name="id" value={b.id}/><ConfirmSubmitButton confirmText={`Delete ${b.code}? This can't be undone.`}>Delete</ConfirmSubmitButton></form></div></div><NfcLinkCopy url={`${siteOrigin}/nfc/${b.code}`} /></div>
>>>>>>> Stashed changes
    </article>)}</div>}
    <Pagination page={page} totalPages={totalPages} basePath="/admin/bracelets" searchParams={{ q: searchParams.q }} />
  </div>;
}
