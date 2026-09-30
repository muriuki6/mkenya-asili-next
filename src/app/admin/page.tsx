import type { Metadata } from "next";
import Link from "next/link";
import { getAdminDashboardStats } from "@/lib/queries/admin";
import { Chip } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";
import { formatUSD, formatDate } from "@/lib/money";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin dashboard" };

const STATUS_TONE = {
  PENDING: "ochre",
  PAID: "moss",
  FULFILLED: "neutral",
  CANCELLED: "clay"
} as const;

export default async function AdminDashboardPage() {
  await requirePermission("dashboard.view", "/admin/");
  const s = await getAdminDashboardStats();

  return (
    <div>
      <div className="border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">Dashboard</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Counted live from the database, not from a cached figure.
        </p>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
        {[
          { v: s.userCount, l: "Users" },
          { v: s.orderCount, l: "Orders" },
          { v: formatUSD(s.revenue), l: "Revenue" },
          { v: s.inStock, l: "In stock" },
          { v: s.artisanCount, l: "Artisans" },
          { v: s.communityCount, l: "Communities" }
        ].map((x) => (
          <div key={x.l}>
            <dd className="font-display text-[clamp(1.6rem,1.3rem+1vw,2.1rem)] leading-none tabular-nums text-ink">
              {x.v}
            </dd>
            <dt className="mt-2.5 font-mono text-label uppercase tracking-wider text-stone">
              {x.l}
            </dt>
          </div>
        ))}
      </dl>

      <section aria-label="Recent orders" className="mt-16">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-ink/15 pb-5">
          <h2 className="text-title-sm text-ink">Recent orders</h2>
          <LinkButton href="/admin/orders" variant="quiet" size="sm">
            All orders
          </LinkButton>
        </div>

        {s.recentOrders.length === 0 ? (
          <div className="mt-8">
            <EmptyState title="No orders yet" body="Orders appear here as soon as one is placed." />
          </div>
        ) : (
          <ul className="border-t border-ink/15">
            {s.recentOrders.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b border-ink/12 py-4"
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
                  <p className="mt-1.5 text-[0.875rem] text-ink">{o.customerName}</p>
                  <p className="mt-0.5 text-[0.8125rem] text-stone">{formatDate(o.createdAt)}</p>
                </div>

                <span className="font-display text-[1.15rem] tabular-nums text-ink">
                  {formatUSD(o.totalAmount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
