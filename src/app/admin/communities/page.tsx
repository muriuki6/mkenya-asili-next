import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listCommunities } from "@/lib/queries/admin";
import { deleteCommunityAction } from "@/lib/admin-actions/communities";
import { Badge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { requirePermission } from "@/lib/admin/actor";
import { COMMUNITY_PHOTOS, photo } from "@/lib/media";

export const metadata: Metadata = { title: "Admin · Communities" };

export default async function AdminCommunitiesPage({ searchParams }: { searchParams: { q?: string; page?: string; error?: string } }) {
  await requirePermission("communities.view", "/admin/communities");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listCommunities(searchParams.q, page);
  return <div className="mx-auto max-w-[1440px]">
    <header className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/15 pb-6"><div><p className="eyebrow">People · Place</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Communities</h1><p className="mt-2 max-w-prose text-sm text-stone">The places and networks that carry the knowledge behind each piece.</p></div><Link href="/admin/communities/new" className="admin-btn">＋ Add community</Link></header>
    <div className="my-5 flex flex-wrap items-center justify-between gap-3"><AdminSearchForm action="/admin/communities" placeholder="Search communities..." defaultValue={searchParams.q}/><span className="font-mono text-[.62rem] uppercase tracking-[.14em] text-stone">{rows.length} communities shown</span></div>
    {searchParams.error && <div className="mb-5"><Alert tone="error">{searchParams.error}</Alert></div>}
    {rows.length === 0 ? <EmptyState title={searchParams.q ? "No communities match that search" : "No communities yet"} body={searchParams.q ? "Try a different community name." : "Document the first community to connect makers, places and their craft."}/> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{rows.map((c, index) => {
      const key = COMMUNITY_PHOTOS[c.slug];
      const image = key ? photo(key) : null;
      return <article key={c.id} className="admin-community-card group admin-card admin-card-lift overflow-hidden">
        <div className="relative h-52 overflow-hidden bg-ivory-deep sm:h-60">{image ? <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes="(max-width: 640px) 100vw, 33vw" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.035]"/> : <div className="plate-empty"><span className="font-display text-8xl text-brand/45">{c.name.slice(0,1)}</span></div>}
          <div className="absolute inset-0 admin-scrim"/><span className="absolute left-4 top-4"><Badge tone={c.status === "ACTIVE" ? "brand" : "ink"}>{c.status}</Badge></span><span className="absolute bottom-4 left-5 font-mono text-[.65rem] uppercase tracking-[.17em] text-bone/80">{c.county} County</span><span className="absolute bottom-3 right-4 font-display text-5xl text-bone/50" aria-hidden="true">{String(index + 1).padStart(2,"0")}</span>
        </div>
        <div className="p-5"><div className="flex items-start justify-between gap-3"><h2 className="font-display text-2xl">{c.name}</h2><Link href={`/admin/members?community=${c.id}`} className="shrink-0 font-mono text-xs tabular-nums text-stone underline underline-offset-4 hover:text-ink">{c.memberCount} {c.memberCount === 1 ? "member" : "members"}</Link></div><p className="mt-2 line-clamp-3 min-h-[4.3rem] text-sm leading-relaxed text-stone">{c.summary}</p><div className="mt-4 flex items-center justify-between border-t border-line pt-3"><Link href={`/admin/members?community=${c.id}`} className="text-xs text-stone underline underline-offset-4 hover:text-ink">Members</Link><div className="flex items-center gap-3"><Link href={`/admin/communities/${c.id}/edit`} className="text-xs font-medium text-brand underline underline-offset-4">Edit</Link><form action={deleteCommunityAction}><input type="hidden" name="id" value={c.id}/><ConfirmSubmitButton confirmText={`Delete ${c.name}? This can't be undone.`}>Delete</ConfirmSubmitButton></form></div></div></div>
      </article>;
    })}</div>}
    <Pagination page={page} totalPages={totalPages} basePath="/admin/communities" searchParams={{ q: searchParams.q }} />
  </div>;
}
