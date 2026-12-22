import { parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { storyContent } from "@/db/schema";
import { listBracelets } from "@/lib/queries/admin";
import { requirePermission } from "@/lib/admin/actor";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import AdminSearchForm from "@/components/admin/AdminSearchForm";
import { getRequestSiteOrigin } from "../site-origin";

export const metadata: Metadata = { title: "Admin · Story pages" };

export default async function AdminStoriesPage({ searchParams }: { searchParams: { q?: string; page?: string; error?: string } }) {
  await requirePermission("products.update", "/admin/stories");
  const siteOrigin = getRequestSiteOrigin();
  const page = parsePage(searchParams.page);
  const { rows, totalPages } = await listBracelets(searchParams.q, page);
  const custom = rows.length ? await db.select({ id: storyContent.braceletId }).from(storyContent).where(inArray(storyContent.braceletId, rows.map((r) => r.id))) : [];
  const customised = new Set(custom.map((c) => c.id));

  return (
    <div className="mx-auto max-w-[1100px]">
      <header className="border-b border-ink/15 pb-6">
        <p className="eyebrow">Shop · NFC</p>
        <h1 className="mt-2 font-display text-4xl">Story pages</h1>
        <p className="mt-3 max-w-2xl text-stone">
          What a customer sees after tapping a bracelet. Each piece has its own page: edit its item name, artisan
          details and video, culture and impact text. Anything left blank uses the design, artisan and community records.
        </p>
      </header>
      <div className="my-5"><AdminSearchForm action="/admin/stories" placeholder="Search by code or design..." defaultValue={searchParams.q} /></div>
      {searchParams.error && <div className="mb-5"><Alert tone="error">{searchParams.error}</Alert></div>}
      {rows.length === 0 ? (
        <EmptyState title="No pieces found" body="Add a bracelet first, then its story page appears here." />
      ) : (
        <ul className="divide-y divide-ink/10 rounded-xl border border-ink/10 bg-white">
          {rows.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-mono text-xs uppercase tracking-wider text-stone">{b.code}</p>
                <p className="font-display text-lg leading-tight">{b.designName}</p>
                <p className="mt-1 flex min-h-11 items-center break-all font-mono text-xs text-stone select-all">{`${siteOrigin}/nfc/${b.code}`}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone={customised.has(b.id) ? "brand" : "quiet"}>{customised.has(b.id) ? "Customised" : "Default text"}</Badge>
                <a href={`/story/${b.code}`} target="_blank" rel="noreferrer" className="hit-link text-sm underline">Preview</a>
                <Link href={`/admin/stories/${b.id}`} className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 text-sm font-semibold text-white">Edit page</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} totalPages={totalPages} basePath="/admin/stories" searchParams={{ q: searchParams.q }} />
    </div>
  );
}
