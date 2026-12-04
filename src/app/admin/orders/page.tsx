import type { Metadata } from "next";
import Link from "next/link";
import { listOrders, getOrderStatusCounts } from "@/lib/queries/admin";
import { StatTile } from "@/components/admin/StatTile";
import { Chip } from "@/components/ui/SectionHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { Swatch } from "@/components/ui/Swatch";
import { formatUSD, formatKes, formatDate } from "@/lib/money";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Orders" };
const FILTERS = [["", "All orders"], ["PENDING", "Pending"], ["PAID", "Paid"], ["FULFILLED", "Fulfilled"], ["CANCELLED", "Cancelled"]] as const;
const STATUS_TONE = { PENDING: "ink", PAID: "brand", FULFILLED: "neutral", CANCELLED: "danger" } as const;

export default async function AdminOrdersPage({ searchParams }: { searchParams: { page?: string; status?: string; q?: string } }) {
  await requirePermission("orders.view", "/admin/orders");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const status = FILTERS.some(([k]) => k && k === searchParams.status) ? (searchParams.status as "PENDING" | "PAID" | "FULFILLED" | "CANCELLED") : undefined;
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const [{ rows, totalPages }, counts] = await Promise.all([listOrders(page, status, q), getOrderStatusCounts()]);
  return <div className="mx-auto max-w-[1280px]">
    <header className="flex flex-wrap items-end justify-between gap-5 border-b border-ink/15 pb-6"><div><p className="eyebrow">Commerce · Fulfilment</p><h1 className="mt-2 font-display text-4xl sm:text-5xl">Orders</h1><p className="mt-2 max-w-prose text-sm text-stone">Recent purchases and the pieces that carry each order. Newest first.</p></div><span className="rounded-full border border-ink/15 px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-stone">{rows.length} on this page</span></header>
    <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile icon="cart" value={counts.total} label="Total orders" />
      <StatTile icon="clock" tone="warn" value={counts.PENDING} label="Pending" note="awaiting payment" />
      <StatTile icon="circleCheck" tone="ok" value={counts.PAID + counts.FULFILLED} label="Paid or fulfilled" />
      <StatTile icon="circleX" tone="danger" value={counts.CANCELLED} label="Cancelled" />
      <StatTile icon="card" tone="ok" value={formatKes(counts.paidSales.KES ?? 0)} label="Paid sales · KES" note={`${formatUSD(counts.paidSales.USD ?? 0)} paid in USD`} />
    </div>
    <form action="/admin/orders" className="mt-6 flex max-w-xl gap-2">
      {status && <input type="hidden" name="status" value={status} />}
      <label className="sr-only" htmlFor="orders-search">Search orders</label>
      <input id="orders-search" name="q" defaultValue={q} placeholder="Search reference, customer, email or phone" className="min-h-11 min-w-0 flex-1 rounded-md border border-line bg-white px-3 text-sm" />
      <button className="min-h-11 rounded-md bg-ink px-4 text-sm font-medium text-white">Search</button>
    </form>
    <nav aria-label="Filter orders" className="mt-6 flex flex-wrap gap-2">
      {FILTERS.map(([k, label]) => {
        const on = (status ?? "") === k;
        const params = new URLSearchParams(); if (k) params.set("status", k); if (q) params.set("q", q);
        return <Link key={k || "all"} href={`/admin/orders${params.size ? `?${params}` : ""}`} aria-current={on ? "page" : undefined} className={`min-h-11 rounded-full border px-4 py-2 text-[0.8125rem] font-medium transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-white text-ink/80 hover:border-brand/50 hover:text-brand-deep"}`}>{label}{k ? ` ${counts[k as keyof typeof counts]}` : ` ${counts.total}`}</Link>;
      })}
    </nav>
    {rows.length === 0 ? <div className="mt-8"><EmptyState title="No orders yet" body="Orders appear here as soon as one is placed at checkout."/></div> : <ul className="mt-7 divide-y divide-line border-y border-line bg-surface/70">{rows.map((o, i) => <li key={o.id} className="group grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-3 px-3 py-4 transition-colors hover:bg-ivory-deep/50 sm:grid-cols-[58px_minmax(0,1.4fr)_minmax(140px,.8fr)_auto] sm:gap-5 sm:px-5">
      <div className="grid h-12 w-12 place-items-center rounded-md bg-ivory-deep sm:h-14 sm:w-14">{o.productVisual ? <Swatch colors={o.productVisual.colors} size={45} beads={18} label={`${o.productVisual.designName} colourway`}/> : <span className="font-display text-lg text-brand" aria-hidden="true">◈</span>}</div>
      <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs tracking-wide text-brand hover:underline">{o.orderRef ?? `#${o.id.slice(0,8)}`}</Link><Chip tone={STATUS_TONE[o.status as keyof typeof STATUS_TONE] ?? "neutral"}>{o.status}</Chip></div><p className="mt-1 truncate text-sm font-medium">{o.customerName}</p><p className="mt-0.5 truncate text-xs text-stone sm:hidden">{formatDate(o.createdAt)}</p></div>
      <div className="hidden min-w-0 sm:block"><p className="truncate text-xs">{o.productVisual?.designName ?? "Order item"}</p><p className="mt-1 text-xs text-stone">{formatDate(o.createdAt)} · {o.customerEmail}</p></div>
      <div className="text-right"><p className="font-display text-lg tabular-nums">{o.currency === "USD" ? formatUSD(o.totalAmount) : formatKes(o.totalAmount)}</p><Link href={`/admin/orders/${o.id}`} className="mt-1 inline-block text-xs text-brand underline underline-offset-4">View order</Link></div>
    </li>)}</ul>}
    <Pagination page={page} totalPages={totalPages} basePath="/admin/orders" searchParams={{ status, q: q || undefined }} />
  </div>;
}
