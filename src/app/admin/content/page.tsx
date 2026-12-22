import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listContent, CONTENT_KINDS, CONTENT_STATUSES } from "@/lib/admin/content";
import { requirePermission } from "@/lib/admin/actor";
import { isContentStatus, isContentKind } from "@/lib/admin/content";
import type { ContentStatus, ContentKind } from "@/db/schema";
import { Chip } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Content" };

const STATUS_TONE = {
  DRAFT: "neutral",
  IN_REVIEW: "ink",
  SCHEDULED: "inv",
  PUBLISHED: "brand",
  ARCHIVED: "danger"
} as const;

/**
 * The editorial list.
 *
 * Counts come from a real `GROUP BY status`, not from counting the rows on this
 * page — otherwise a filter would change the numbers beside the filter, and the
 * numbers would be wrong.
 */
export default async function AdminContentPage({
  searchParams
}: {
  searchParams: { status?: string; kind?: string; q?: string; notice?: string; error?: string };
}) {
  await requirePermission("content.view", "/admin/content");

  const status = isContentStatus(searchParams.status ?? "") ? (searchParams.status as ContentStatus) : undefined;
  const kind = isContentKind(searchParams.kind ?? "") ? (searchParams.kind as ContentKind) : undefined;
  const { rows, counts } = await listContent({
    status,
    kind,
    search: searchParams.q?.trim() || undefined
  });

  const total = [...counts.values()].reduce((a, b) => a + b, 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-6">
        <div>
          <h1 className="text-title-sm text-ink">Content</h1>
          <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
            Stories, articles, culture, heritage and destinations. An entry is created as a draft
            and stays invisible to the public until it is published, which is a separate decision.
          </p>
        </div>
        <Link
          href="/admin/content/new"
          className="rounded-[3px] bg-ink px-4 py-2 font-mono text-label uppercase tracking-wider text-bone transition-opacity hover:opacity-90"
        >
          New entry
        </Link>
      </div>

      {(searchParams.notice || searchParams.error) && (
        <p
          className={`mt-6 border-l-2 pl-4 text-[0.9375rem] ${
            searchParams.error ? "border-danger text-danger" : "border-brand text-brand"
          }`}
        >
          {searchParams.error ?? searchParams.notice}
        </p>
      )}

      {/* Real counts, and a link per status so the filter is always honest. */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link href="/admin/content">
          <Chip tone={status ? "neutral" : "brand"}>All {total}</Chip>
        </Link>
        {CONTENT_STATUSES.filter((s) => (counts.get(s.key) ?? 0) > 0 || s.key === status).map((s) => (
          <Link key={s.key} href={`/admin/content?status=${s.key}`}>
            <Chip tone={status === s.key ? "brand" : "neutral"}>
              {s.label} {counts.get(s.key) ?? 0}
            </Chip>
          </Link>
        ))}
      </div>

      <form method="get" action="/admin/content" className="mt-4 flex flex-wrap gap-3">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        {kind ? <input type="hidden" name="kind" value={kind} /> : null}
        <input
          name="q"
          aria-label="Search titles and standfirsts"
          defaultValue={searchParams.q}
          placeholder="Search titles and standfirsts"
          className="min-h-[40px] flex-1 rounded-[3px] border border-ink/20 bg-bone px-3.5 py-2 text-[0.9375rem] text-ink placeholder:text-stone focus:border-brand focus:outline-none"
        />
        <select
          name="kind"
          aria-label="Kind"
          defaultValue={kind ?? ""}
          className="min-h-[40px] rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-[0.9375rem] text-ink focus:border-brand focus:outline-none"
        >
          <option value="">Every kind</option>
          {CONTENT_KINDS.map((k) => (
            <option key={k.key} value={k.key}>
              {k.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="min-h-[40px] rounded-[3px] border border-ink/25 px-4 font-mono text-label uppercase tracking-wider text-ink hover:border-ink/50"
        >
          Filter
        </button>
      </form>

      {rows.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="Nothing here yet"
            body={
              status || kind || searchParams.q
                ? "No entries match this filter."
                : "Entries appear here once someone writes one. Nothing is public until it is published."
            }
          />
        </div>
      ) : (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
          {rows.map((e) => (
            <li key={e.id} className="admin-card admin-card-lift overflow-hidden">
              <div className="media media-zoom relative h-52 sm:h-60">
                {e.cover ? <Image src={e.cover.url} alt={e.cover.alt} width={960} height={640} unoptimized sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" className="object-cover" /> : <div className="plate-empty text-brand"><span className="font-display text-7xl opacity-60" aria-hidden="true">{e.kind === "DESTINATION" ? "⌖" : "✳"}</span><span className="sr-only">No cover image</span></div>}
                <div className="absolute inset-0 admin-scrim"/><span className="absolute bottom-4 left-4"><Chip tone={STATUS_TONE[e.status] ?? "neutral"}>{e.status.toLowerCase().replace(/_/g, " ")}</Chip></span>
              </div>
              <div className="p-5">
                <p className="font-mono text-xs uppercase tracking-[.17em] text-brand-deep">{CONTENT_KINDS.find((k) => k.key === e.kind)?.label ?? e.kind}</p>
                <Link
                  href={`/admin/content/${e.id}`}
                  className="mt-2 block font-display text-2xl leading-tight text-ink underline-offset-4 hover:underline"
                >
                  {e.title}
                </Link>
                <p className="mt-2 min-h-[3.8rem] text-sm leading-relaxed text-stone">
                  {e.summary}
                </p>
                <p className="mt-4 border-t border-line pt-3 font-mono text-xs uppercase tracking-wider text-stone">
                  {e.author} &middot; Updated {formatDate(e.updatedAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
