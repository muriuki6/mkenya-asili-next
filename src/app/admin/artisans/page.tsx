import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listArtisans } from "@/lib/queries/admin";
import { deleteArtisanAction } from "@/lib/admin-actions/artisans";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { requirePermission } from "@/lib/admin/actor";
import { COMMUNITY_PHOTOS, photo } from "@/lib/media";

export const metadata: Metadata = { title: "Admin · Artisans" };

export default async function AdminArtisansPage({ searchParams }: { searchParams: { q?: string; page?: string; error?: string } }) {
  await requirePermission("artisans.view", "/admin/artisans");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listArtisans(searchParams.q, page);
  return <div className="mx-auto max-w-[1440px]">
    <header className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/15 pb-6"><div><p className="eyebrow">People · Makers</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Artisans</h1><p className="mt-2 max-w-prose text-sm text-stone">A directory of the people whose skill, knowledge and time make each piece.</p></div><Link href="/admin/artisans/new" className="admin-btn">＋ Add artisan</Link></header>
    <div className="my-5 flex flex-wrap items-center justify-between gap-3"><AdminSearchForm action="/admin/artisans" placeholder="Search artisans..." defaultValue={searchParams.q}/><span className="font-mono text-[.62rem] uppercase tracking-[.14em] text-stone">{rows.length} maker profiles</span></div>
    {searchParams.error && <div className="mb-5"><Alert tone="error">{searchParams.error}</Alert></div>}
    {rows.length === 0 ? <EmptyState title={searchParams.q ? "No artisans match that search" : "No artisans yet"} body={searchParams.q ? "Try another name." : "Add a maker profile to connect people with their craft and community."}/> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{rows.map((a) => {
      const key = COMMUNITY_PHOTOS[a.communitySlug];
      const image = key ? photo(key) : null;
      return <article key={a.id} className="group admin-card admin-card-lift overflow-hidden">
        <div className="relative h-52 overflow-hidden bg-ivory-deep">{image ? <Image src={image.src} alt={`${a.communityName}: ${image.alt}`} width={image.width} height={image.height} sizes="(max-width: 640px) 100vw, 33vw" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]"/> : <div className="plate-empty"><span className="font-display text-8xl text-brand/50" aria-hidden="true">{a.name.slice(0,1)}</span></div>}<div className="absolute inset-0 admin-scrim"/><span className="absolute bottom-4 left-5 font-mono text-[.63rem] uppercase tracking-[.15em] text-bone/80">{a.communityName} · {a.origin}</span><span className="absolute right-4 top-4 rounded-full border border-bone/30 bg-ink/20 px-2.5 py-1 text-[.6rem] text-bone backdrop-blur-sm">Community view</span></div>
        <div className="p-5"><h2 className="font-display text-2xl">{a.name}</h2><p className="mt-1 text-sm text-brand-deep">{a.specialization}</p><div className="mt-4 flex items-end justify-between border-t border-line pt-3"><div><p className="font-display text-xl tabular-nums">{a.piecesMade}</p><p className="text-[.62rem] uppercase tracking-wider text-stone">Pieces made · recorded</p></div><div className="flex items-center gap-3"><Link href={`/admin/artisans/${a.id}/edit`} className="text-xs font-medium text-brand underline underline-offset-4">Edit profile</Link><form action={deleteArtisanAction}><input type="hidden" name="id" value={a.id}/><ConfirmSubmitButton confirmText={`Delete ${a.name}? This can't be undone.`}>Delete</ConfirmSubmitButton></form></div></div><p className="mt-3 text-[.62rem] text-stone">Photograph shows the maker&apos;s community, not an individual portrait.</p></div>
      </article>;
    })}</div>}
    <Pagination page={page} totalPages={totalPages} basePath="/admin/artisans" searchParams={{ q: searchParams.q }}/>
  </div>;
}
