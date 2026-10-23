import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { setCategoryStatusAction, setCollectionStatusAction } from "@/lib/admin-actions/taxonomy";
import type { AdminRow, Kind } from "@/lib/queries/collections";

const COPY = {
  collection: { plural: "Collections", singular: "collection", blurb: "Named groups of designs, shown on the public Collections page with a cover and a colour ring.", base: "/admin/collections" },
  category: { plural: "Categories", singular: "category", blurb: "The kind of piece a design is. Shoppers can filter the shop by category.", base: "/admin/categories" }
} as const;

const tone = (s: AdminRow["status"]) => (s === "PUBLISHED" ? "brand" : s === "ARCHIVED" ? "danger" : "ink");

export default function TaxonomyAdminList({ kind, rows, saved, error }: { kind: Kind; rows: AdminRow[]; saved?: boolean; error?: string }) {
  const c = COPY[kind];
  const act = kind === "collection" ? setCollectionStatusAction : setCategoryStatusAction;
  const publicHref = (r: AdminRow) => (kind === "collection" ? `/collections/${r.slug}` : `/shop?category=${encodeURIComponent(r.label)}`);

  return (
    <div className="mx-auto max-w-[1100px]">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/15 pb-6">
        <div>
          <p className="eyebrow">Shop · Catalogue</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">{c.plural}</h1>
          <p className="mt-2 max-w-prose text-sm text-stone">{c.blurb}</p>
        </div>
        <Link href={`${c.base}/new`} className="admin-btn">＋ New {c.singular}</Link>
      </header>

      <div className="mt-5 space-y-3" aria-live="polite">
        {saved && <Alert tone="success">Saved. The public site is updated.</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
      </div>

      {rows.length === 0 ? (
        <div className="mt-6">
          <EmptyState title={`No ${c.plural.toLowerCase()} yet`} body={`Create the first ${c.singular} to start organising the catalogue.`} />
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-ink/12 border-y border-ink/12">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-4 py-4">
              <div className="h-16 w-16 flex-none overflow-hidden bg-bone-dim">
                {r.coverImageId ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/product-image/${r.coverImageId}?size=thumb`} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="grid h-full w-full place-items-center font-mono text-[0.6rem] uppercase tracking-wider text-stone">Auto</span>
                )}
              </div>
              <div className="min-w-[12rem] flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <Link href={`${c.base}/${r.id}/edit`} className="font-display text-xl hover:text-brand">{r.label}</Link>
                  <Badge tone={tone(r.status)}>{r.status}</Badge>
                  {r.featured && <Badge tone="brand">FEATURED</Badge>}
                </p>
                <p className="mt-1 text-xs text-stone">
                  {r.designCount} {r.designCount === 1 ? "design" : "designs"} · {r.pieceCount} {r.pieceCount === 1 ? "piece" : "pieces"}
                  {r.status === "PUBLISHED" && (
                    <> · <Link href={publicHref(r)} className="text-brand underline underline-offset-4">View on site</Link></>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link href={`${c.base}/${r.id}/edit`} className="text-xs font-medium text-brand underline underline-offset-4">Edit</Link>
                {r.status !== "PUBLISHED" && r.status !== "ARCHIVED" && (
                  <form action={act}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="PUBLISHED" /><button type="submit" className="text-xs font-semibold text-brand hover:underline">Publish</button></form>
                )}
                {r.status === "PUBLISHED" && (
                  <form action={act}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="DRAFT" />
                    <ConfirmSubmitButton confirmText={`Unpublish ${r.label}? It disappears from the public site until you publish it again.`} className="text-xs font-semibold text-stone hover:underline">Unpublish</ConfirmSubmitButton></form>
                )}
                {r.status === "ARCHIVED" ? (
                  <form action={act}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="DRAFT" /><button type="submit" className="text-xs font-semibold text-brand hover:underline">Restore</button></form>
                ) : (
                  <form action={act}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="ARCHIVED" />
                    <ConfirmSubmitButton confirmText={`Archive ${r.label}? It is hidden everywhere. Its pieces and history are kept, and you can restore it later.`}>Archive</ConfirmSubmitButton></form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
