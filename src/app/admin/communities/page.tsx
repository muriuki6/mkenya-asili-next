import { parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listCommunities, listCommunityCounties } from "@/lib/queries/admin";
import { deleteCommunityAction } from "@/lib/admin-actions/communities";
import { Pagination } from "@/components/ui/Pagination";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, FilterSelect } from "@/components/admin/FilterBar";
import { AdminIcon } from "@/components/admin/AdminIcon";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { requirePermission } from "@/lib/admin/actor";
import { COMMUNITY_PHOTOS, photo } from "@/lib/media";

export const metadata: Metadata = { title: "Admin · Communities" };

export default async function AdminCommunitiesPage({
  searchParams
}: {
  searchParams: { q?: string; page?: string; error?: string; county?: string; status?: string };
}) {
  await requirePermission("communities.view", "/admin/communities");
  const page = parsePage(searchParams.page);
  const status = searchParams.status === "ACTIVE" || searchParams.status === "FUTURE" ? searchParams.status : undefined;
  const county = searchParams.county || undefined;
  const [{ rows, totalPages, total }, counties] = await Promise.all([
    listCommunities(searchParams.q, page, { county, status }),
    listCommunityCounties()
  ]);

  return (
    <div className="mx-auto max-w-[1440px]">
      <header className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <h1 className="font-display text-[2.4rem] leading-[1.05] sm:text-[2.9rem]">Communities</h1>
          <p className="mt-3 max-w-prose text-[1rem] text-ink/65">Manage the communities that are part of the Mkenya Asili network.</p>
        </div>
        <Link href="/admin/communities/new" className="admin-btn !min-h-[3rem]">
          <span aria-hidden="true" className="text-lg leading-none">+</span> Add community
        </Link>
      </header>

      <div className="mt-7">
        <FilterBar action="/admin/communities" q={searchParams.q} placeholder="Search communities…">
          <FilterSelect name="county" label="County" value={county} options={[{ value: "", label: "All counties" }, ...counties.map((c) => ({ value: c, label: c }))]} />
          <FilterSelect
            name="status"
            label="Status"
            value={status}
            options={[
              { value: "", label: "All statuses" },
              { value: "ACTIVE", label: "Active" },
              { value: "FUTURE", label: "Upcoming" }
            ]}
          />
          <span className="ml-auto text-[0.9rem] text-ink/60">
            {total} {total === 1 ? "community" : "communities"}
          </span>
        </FilterBar>
      </div>

      {searchParams.error && (
        <div className="mt-5">
          <Alert tone="error">{searchParams.error}</Alert>
        </div>
      )}

      <div className="mt-6">
        {rows.length === 0 ? (
          <EmptyState
            title={searchParams.q || county || status ? "No communities match those filters" : "No communities yet"}
            body={searchParams.q || county || status ? "Try a different name, county or status." : "Document the first community to connect makers, places and their craft."}
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((c) => {
              const key = COMMUNITY_PHOTOS[c.slug];
              const image = key ? photo(key) : null;
              const active = c.status === "ACTIVE";
              return (
                <article key={c.id} className="admin-community-card group overflow-hidden rounded-[20px] border border-[rgb(236_221_215)] bg-white shadow-[0_22px_44px_-34px_rgb(120_40_40/0.4)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_50px_-30px_rgb(120_40_40/0.5)]">
                  <div className="relative h-48 overflow-hidden bg-ivory-deep sm:h-52">
                    {image ? (
                      <Image
                        src={image.src}
                        alt={image.alt}
                        width={image.width}
                        height={image.height}
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className={`h-full w-full object-cover transition duration-700 group-hover:scale-[1.04] ${active ? "" : "opacity-80 saturate-75"}`}
                      />
                    ) : (
                      <div className="plate-empty">
                        <span className="font-display text-8xl text-brand/45">{c.name.slice(0, 1)}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-display text-[1.45rem] leading-tight">{c.name}</h2>
                      <span className={active ? "admin-chip is-good !text-xs uppercase tracking-wide" : "admin-chip is-warn !text-xs uppercase tracking-wide"}>
                        {active ? "Active" : "Upcoming"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[0.85rem] text-ink/60">{/county$/i.test(c.county) ? c.county : `${c.county} County`}</p>
                    <p className="mt-2 line-clamp-2 min-h-[2.8rem] text-[0.875rem] leading-relaxed text-ink/65">{c.summary}</p>
                    <div className="mt-4 flex items-center justify-between border-t border-[rgb(240_230_226)] pt-3.5">
                      <Link href={`/admin/communities/${c.id}/edit`} className="inline-flex items-center gap-1.5 text-[0.85rem] font-semibold text-brand hover:text-brand-deep">
                        View details <AdminIcon name="arrowRight" className="h-3.5 w-3.5" />
                      </Link>
                      <div className="flex items-center gap-3">
                        <Link href={`/admin/members?community=${c.id}`} className="text-[0.8rem] tabular-nums text-ink/60 hover:text-brand">
                          {c.memberCount} {c.memberCount === 1 ? "member" : "members"}
                        </Link>
                        <details className="admin-more relative">
                          <summary aria-label={`More for ${c.name}`} className="grid h-8 w-8 cursor-pointer list-none place-items-center rounded-full text-lg leading-none text-ink/70 hover:bg-brand/10 hover:text-brand">
                            ···
                          </summary>
                          <div className="absolute bottom-full right-0 z-20 mb-1 w-44 rounded-2xl bg-white p-2 shadow-[0_28px_60px_-24px_rgb(60_20_20/0.45)] ring-1 ring-ink/10">
                            <Link href={`/admin/communities/${c.id}/edit`} className="block rounded-xl px-3 py-2 text-[0.875rem] text-ink/85 hover:bg-brand/10 hover:text-brand">
                              Edit
                            </Link>
                            <form action={deleteCommunityAction} className="px-3 py-2">
                              <input type="hidden" name="id" value={c.id} />
                              <ConfirmSubmitButton confirmText={`Delete ${c.name}? This can't be undone.`}>Delete</ConfirmSubmitButton>
                            </form>
                          </div>
                        </details>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      <Pagination page={page} totalPages={totalPages} basePath="/admin/communities" searchParams={{ q: searchParams.q, county, status }} />
    </div>
  );
}
