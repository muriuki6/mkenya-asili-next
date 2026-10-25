import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/actor";
import {
  listDesignStock,
  getDesignStock,
  getStockSummary,
  listMovements,
  type StockFilter,
  type StockState
} from "@/lib/queries/inventory";
import { Chip } from "@/components/ui/SectionHeader";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { StatTile } from "@/components/admin/StatTile";
import StockAdjustmentForm from "@/components/admin/StockAdjustmentForm";
import MovementTable from "@/components/admin/MovementTable";
import { ProductImage } from "@/components/ui/ProductImage";
import { getPrimaryImageIdsByDesignIds } from "@/lib/queries/design-images";

export const metadata: Metadata = { title: "Admin · Stock" };

/**
 * Stock, by design.
 *
 * There is no stock count anywhere in this application, and this page is the
 * reason that is not a gap. Every bracelet is a single hand-made, individually
 * coded, individually tagged object, so a design's availability *is* the number
 * of its pieces still unsold — not a number in a column that has to be kept in
 * step with them. A design is out of stock when the last piece is gone, and
 * nothing can make the page disagree with the public shop, because both read the
 * same rows.
 *
 * The corollary is that stock cannot be typed in: an administrator can return
 * withdrawn pieces to sale, take sellable pieces off sale, and set the level at
 * which the design is flagged as low. Adding genuinely new stock means making
 * new pieces, which happens in the Pieces screen.
 */
const FILTERS: { key: StockFilter; label: string }[] = [
  { key: "all", label: "All designs" },
  { key: "OUT_OF_STOCK", label: "Out of stock" },
  { key: "LOW", label: "Low" },
  { key: "IN_STOCK", label: "In stock" }
];

const STATE_TONE = {
  OUT_OF_STOCK: "danger",
  LOW: "ink",
  IN_STOCK: "brand"
} as const as Record<StockState, "danger" | "ink" | "brand">;

const STATE_LABEL = {
  OUT_OF_STOCK: "Out of stock",
  LOW: "Low",
  IN_STOCK: "In stock"
} as const as Record<StockState, string>;

export default async function AdminInventoryPage({
  searchParams
}: {
  searchParams: { filter?: string; q?: string; page?: string; design?: string; error?: string; success?: string };
}) {
  await requirePermission("inventory.view", "/admin/inventory");

  const filter = (FILTERS.find((f) => f.key === searchParams.filter)?.key ?? "all") as StockFilter;
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const focusId = searchParams.design;

  const [summary, stock, movements] = await Promise.all([
    getStockSummary(),
    listDesignStock(filter, searchParams.q, page),
    listMovements(focusId, 1, 20)
  ]);

  // The focused design may be on another page of the filtered list, or hidden by
  // the active filter entirely, so it is read directly rather than picked out of
  // the rows above. A link to a design that no longer exists is answered, not
  // silently dropped.
  const focused = focusId ? await getDesignStock(focusId) : null;
  const photos = await getPrimaryImageIdsByDesignIds(stock.rows.map((row) => row.designId));

  return (
    <div>
      <div className="border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">Stock</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Availability per design, counted from the pieces themselves. Every change is recorded
          with its reason, so the number can always be explained.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon="box" value={summary.total} label="Total designs" />
        <StatTile icon="circleCheck" tone="ok" value={summary.inStock} label="In stock" />
        <StatTile icon="warn" tone="warn" value={summary.low} label="Low stock" note="at or under threshold" />
        <StatTile icon="circleX" tone="danger" value={summary.out} label="Out of stock" note="no unsold pieces" />
      </div>

      {searchParams.error && (
        <div className="mt-6">
          <Alert tone="error">{searchParams.error}</Alert>
        </div>
      )}
      {searchParams.success && (
        <div className="mt-6">
          <Alert tone="success">{searchParams.success}</Alert>
        </div>
      )}

      <nav aria-label="Filter by stock state" className="mt-8 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Link
              key={f.key}
              href={`/admin/inventory?filter=${f.key}`}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "min-h-[40px] rounded-full border border-brand bg-brand px-4 py-2 text-[0.8125rem] font-medium text-white"
                  : "min-h-[40px] rounded-full border border-line bg-white px-4 py-2 text-[0.8125rem] font-medium text-ink/80 transition-colors hover:border-brand/50 hover:text-brand-deep"
              }
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      {stock.rows.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={filter === "all" ? "No designs yet" : `No designs are ${STATE_LABEL[filter as StockState].toLowerCase()}`}
            body={
              filter === "all"
                ? "Stock appears once a design exists."
                : "Try a different filter to see the rest of the catalogue."
            }
            action={
              filter === "all" ? (
                <Link href="/admin/designs/new" className="text-brand underline underline-offset-4">
                  Add a design
                </Link>
              ) : (
                <Link href="/admin/inventory" className="text-brand underline underline-offset-4">
                  Show all designs
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[46rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink/15 text-left font-mono text-label uppercase tracking-wider text-stone">
                <th className="py-2.5 pr-4 font-normal">Design</th>
                <th className="py-2.5 pr-4 font-normal">State</th>
                <th className="py-2.5 pr-4 text-right font-normal">Unsold</th>
                <th className="py-2.5 pr-4 text-right font-normal">Sold</th>
                <th className="py-2.5 pr-4 text-right font-normal">Threshold</th>
                <th className="py-2.5 font-normal"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {stock.rows.map((row) => (
                <tr key={row.designId} className="border-b border-ink/12">
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-3"><ProductImage imageId={photos.get(row.designId)?.id} alt={`${row.name} design`} placeholderSize="sm" className="h-11 w-12 shrink-0 rounded" /><div><p className="font-medium text-ink">{row.name}</p><p className="mt-0.5 text-[0.8125rem] text-stone">{row.artisanName} · {row.communityName}{photos.has(row.designId) ? "" : " · No photo"}</p></div></div>
                  </td>
                  <td className="py-4 pr-4">
                    <Chip tone={STATE_TONE[row.status]}>{STATE_LABEL[row.status]}</Chip>
                  </td>
                  <td className="py-4 pr-4 text-right font-mono tabular-nums text-ink">{row.inStock}</td>
                  <td className="py-4 pr-4 text-right font-mono tabular-nums text-stone">{row.soldPieces}</td>
                  <td className="py-4 pr-4 text-right font-mono tabular-nums text-stone">
                    {row.lowStockThreshold}
                  </td>
                  <td className="py-4 text-right">
                    <Link
                      href={`/admin/designs/${row.designId}/edit#photos`}
                      className="font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
                    >
                      Photos
                    </Link>
                    <Link href={`/admin/inventory?design=${row.designId}`} className="ml-3 font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink">Adjust</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={stock.totalPages}
        basePath="/admin/inventory"
        searchParams={{ filter: searchParams.filter, q: searchParams.q }}
      />

      {focusId && (
        <section className="mt-14 border-t border-ink/15 pt-8">
          <h2 className="text-title-xs text-ink">Adjust stock</h2>
          {focused ? (
            <StockAdjustmentForm design={focused} />
          ) : (
            <p className="mt-3 text-[0.9375rem] text-stone">That design no longer exists.</p>
          )}
        </section>
      )}

      <section className="mt-14 border-t border-ink/15 pt-8">
        <h2 className="text-title-xs text-ink">
          {focused ? `History — ${focused.name}` : "Recent changes"}
        </h2>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Every adjustment, newest first. Nothing here is ever edited or removed.
        </p>
        <div className="mt-6">
          <MovementTable rows={movements.rows} />
        </div>
        {movements.totalCount > movements.rows.length && (
          <p className="mt-4 text-[0.8125rem] text-stone">
            Showing the {movements.rows.length} most recent of {movements.totalCount}.
          </p>
        )}
      </section>
    </div>
  );
}
