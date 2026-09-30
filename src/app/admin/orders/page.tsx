import type { Metadata } from "next";
import Link from "next/link";
import { listOrders } from "@/lib/queries/admin";
import { Chip } from "@/components/ui/SectionHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatUSD, formatDate } from "@/lib/money";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Orders" };

const STATUS_TONE = {
  PENDING: "ochre",
  PAID: "moss",
  FULFILLED: "neutral",
  CANCELLED: "clay"
} as const;

export default async function AdminOrdersPage({ searchParams }: { searchParams: { page?: string } }) {
  await requirePermission("orders.view", "/admin/orders");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { rows, totalPages } = await listOrders(page);

  return (
    <div>
      <div className="border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">Orders</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Newest first. Each order carries the ledger split for its own items, which is what the
          public impact page totals.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="No orders yet" body="Orders appear here as soon as one is placed at checkout." />
        </div>
      ) : (
        <ul className="mt-10 border-t border-ink/15">
          {rows.map((o) => (
            <li
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-ink/15 py-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="font-mono text-[0.875rem] tracking-wide text-moss transition-colors hover:text-ink"
                  >
                    #{o.id.slice(0, 8)}
                  </Link>
                  <Chip tone={STATUS_TONE[o.status as keyof typeof STATUS_TONE] ?? "neutral"}>
                    {o.status}
                  </Chip>
                </div>
                <p className="mt-1.5 text-[0.9375rem] text-ink">{o.customerName}</p>
                <p className="mt-0.5 text-[0.8125rem] text-stone">
                  {o.customerEmail} &middot; {formatDate(o.createdAt)}
                </p>
              </div>

              <span className="font-display text-[1.25rem] tabular-nums text-ink">
                {formatUSD(o.totalAmount)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Pagination page={page} totalPages={totalPages} basePath="/admin/orders" />
    </div>
  );
}
