import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, like, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { payments, orders, paymentEvents, users, type PaymentStatusValue } from "@/db/schema";
import { requirePermission } from "@/lib/admin/actor";
import { AdminPageHeader } from "@/components/admin/AdminChrome";
import { Chip } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatTile } from "@/components/admin/StatTile";
import { formatDateTime } from "@/lib/money";
import { fromMinor } from "@/lib/payments/money";
import { expireStale } from "@/lib/payments/service";

export const metadata: Metadata = { title: "Admin · Payments" };
export const dynamic = "force-dynamic";

const TONE = { SUCCEEDED: "brand", PENDING: "ink", INITIATED: "ink", FAILED: "danger", CANCELLED: "danger", EXPIRED: "danger" } as const;
const STATUSES = ["INITIATED", "PENDING", "SUCCEEDED", "FAILED", "CANCELLED", "EXPIRED"];
const METHODS = [["MPESA", "M-Pesa"], ["CARD", "Card"]];

export default async function AdminPaymentsPage({ searchParams }: { searchParams: { q?: string; status?: string; method?: string } }) {
  await requirePermission("payments.view", "/admin/payments");
  // There is no background job, so stale pending payments are settled whenever staff look.
  try { await expireStale(); } catch (e) { console.error("[payments] expiry sweep failed", e); }

  const q = (searchParams.q ?? "").trim().slice(0, 80);
  const where: SQL[] = [];
  if (STATUSES.includes(searchParams.status ?? "")) where.push(eq(payments.status, searchParams.status as PaymentStatusValue));
  if (METHODS.some(([m]) => m === searchParams.method)) where.push(eq(payments.method, searchParams.method!));
  if (q) {
    const pat = `%${q.replace(/[%_]/g, "")}%`;
    where.push(or(like(payments.orderId, pat), like(payments.receipt, pat), like(payments.providerRef, pat), like(payments.id, pat))!);
  }
  const rows = await db.select({ p: payments, email: users.email }).from(payments).innerJoin(orders, eq(orders.id, payments.orderId)).innerJoin(users, eq(users.id, orders.userId)).where(where.length ? and(...where) : undefined).orderBy(desc(payments.createdAt)).limit(200);
  const late = new Set((await db.select({ id: paymentEvents.paymentId }).from(paymentEvents).where(eq(paymentEvents.source, "late-success")).all()).map((r) => r.id));
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(payments);
  const byStatus = await db.select({ s: payments.status, c: sql<number>`count(*)` }).from(payments).groupBy(payments.status);
  const cnt = (...k: string[]) => byStatus.filter((r) => k.includes(r.s)).reduce((a, r) => a + Number(r.c), 0);

  return (
    <div className="mx-auto max-w-[1280px]">
      <AdminPageHeader title="Payments" description="Every payment attempt and what the provider said. Statuses change only on the provider’s word; nothing here can mark a payment as paid." />
      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon="card" value={n} label="All payments" />
        <StatTile icon="clock" tone="warn" value={cnt("INITIATED", "PENDING")} label="In progress" />
        <StatTile icon="circleCheck" tone="ok" value={cnt("SUCCEEDED")} label="Succeeded" />
        <StatTile icon="circleX" tone="danger" value={cnt("FAILED", "CANCELLED", "EXPIRED")} label="Failed, cancelled or expired" />
      </div>
      <form className="mt-6 flex flex-wrap items-end gap-3" role="search">
        <label className="text-xs text-stone">Search<input name="q" defaultValue={q} placeholder="Order, receipt or reference" className="mt-1 block w-64 rounded-[10px] border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15" /></label>
        <label className="text-xs text-stone">Status<select name="status" defaultValue={searchParams.status ?? ""} className="mt-1 block rounded-[10px] border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"><option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="text-xs text-stone">Method<select name="method" defaultValue={searchParams.method ?? ""} className="mt-1 block rounded-[10px] border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"><option value="">All</option>{METHODS.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select></label>
        <button className="min-h-[40px] rounded-[10px] bg-brand px-5 py-2 text-sm font-medium text-white hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40">Filter</button>
      </form>
      <p className="mt-3 text-xs text-stone">{rows.length} shown of {n} payments</p>
      {rows.length === 0 ? <div className="mt-6"><EmptyState title="No payments" body={n === 0 ? "Payments appear here once customers pay at checkout and a provider is connected." : "Nothing matches that filter."} /></div> : (
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <caption className="sr-only">Payments</caption>
          <thead><tr className="border-b border-ink/25 font-mono text-[.65rem] uppercase tracking-wider text-stone">{["Payment", "Order", "Method", "Amount", "Status", "Created"].map((h) => <th key={h} scope="col" className="py-3 pr-4 font-normal">{h}</th>)}</tr></thead>
          <tbody>{rows.map(({ p, email }) => (
            <tr key={p.id} className="border-b border-ink/10">
              <td className="py-3 pr-4"><Link href={`/admin/payments/${p.id}`} className="font-mono text-xs text-brand hover:underline">{p.id.slice(0, 8)}</Link>{late.has(p.id) && <span className="ml-2"><Chip tone="danger">late success</Chip></span>}</td>
              <td className="py-3 pr-4"><Link href={`/admin/orders/${p.orderId}`} className="font-mono text-xs hover:underline">#{p.orderId.slice(0, 8)}</Link><div className="text-xs text-stone">{email}</div></td>
              <td className="py-3 pr-4">{p.method === "MPESA" ? "M-Pesa" : "Card"}</td>
              <td className="py-3 pr-4 tabular-nums">{p.currency} {fromMinor(p.amountMinor).toLocaleString("en-KE")}</td>
              <td className="py-3 pr-4"><Chip tone={TONE[p.status as keyof typeof TONE] ?? "neutral"}>{p.status}</Chip></td>
              <td className="py-3 text-xs text-stone">{formatDateTime(p.createdAt)}</td>
            </tr>))}</tbody>
        </table></div>)}
    </div>
  );
}
