import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { payments, paymentEvents, refunds, orders } from "@/db/schema";
import { requirePermission, requireAdmin, actorCan } from "@/lib/admin/actor";
import { AdminPageHeader } from "@/components/admin/AdminChrome";
import { Chip } from "@/components/ui/SectionHeader";
import { DataRow } from "@/components/ui/Stat";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/money";
import { fromMinor } from "@/lib/payments/money";
import { reverifyPaymentAction, recordRefundAction } from "@/lib/admin-actions/payments";

export const metadata: Metadata = { title: "Admin · Payment" };
export const dynamic = "force-dynamic";

export default async function AdminPaymentDetail({ params, searchParams }: { params: { id: string }; searchParams: { checked?: string; success?: string; error?: string } }) {
  await requirePermission("payments.view", "/admin/payments");
  const actor = await requireAdmin("/admin/payments");
  const [p] = await db.select().from(payments).where(eq(payments.id, params.id)).limit(1);
  if (!p) notFound();
  const events = await db.select().from(paymentEvents).where(eq(paymentEvents.paymentId, p.id)).orderBy(asc(paymentEvents.createdAt));
  const refs = await db.select().from(refunds).where(eq(refunds.paymentId, p.id)).orderBy(desc(refunds.createdAt));
  const [order] = await db.select({ status: orders.status }).from(orders).where(eq(orders.id, p.orderId)).limit(1);
  const refunded = refs.reduce((a, r) => a + r.amountMinor, 0);
  const canVerify = actorCan(actor, "payments.verify") && (p.status === "PENDING" || p.status === "FAILED" || p.status === "EXPIRED" || p.status === "CANCELLED");
  const canRefund = actorCan(actor, "payments.refund") && p.status === "SUCCEEDED" && refunded < p.amountMinor;
  const late = events.some((e) => e.source === "late-success");

  return (
    <div className="mx-auto max-w-[1000px]">
      <p className="font-mono text-label uppercase tracking-wider text-stone"><Link href="/admin/payments" className="hover:text-ink">Payments</Link></p>
      <div className="mt-3"><AdminPageHeader title={`Payment ${p.id.slice(0, 8)}`} description={`${p.method === "MPESA" ? "M-Pesa" : "Card"} · order status ${order?.status ?? "unknown"}`} actions={<Chip tone={p.status === "SUCCEEDED" ? "brand" : p.status === "PENDING" || p.status === "INITIATED" ? "ink" : "danger"}>{p.status}</Chip>} /></div>
      <div className="mt-6 space-y-3 max-w-prose">
        {searchParams.success && <Alert tone="success">Saved.</Alert>}
        {searchParams.error && <Alert tone="error">{searchParams.error}</Alert>}
        {searchParams.checked && <Alert tone="info">Provider check result: {searchParams.checked}. The status above is whatever the provider confirmed.</Alert>}
        {late && <Alert tone="error">A success message arrived after this payment had already failed or expired. Money may have left the customer’s account. Check the provider’s dashboard and arrange a refund or manual reconciliation.</Alert>}
      </div>
      <dl className="mt-8 border-t border-ink/15">
        <DataRow k="Order" v={`#${p.orderId.slice(0, 8)}`} />
        <DataRow k="Amount" v={`${p.currency} ${fromMinor(p.amountMinor).toLocaleString("en-KE")}`} />
        <DataRow k="FX rate locked" v={p.fxRateToKes ? `1 USD = ${p.fxRateToKes} KES` : "n/a"} />
        <DataRow k="Provider" v={p.provider} />
        <DataRow k="Provider reference" v={p.providerRef ?? "—"} />
        <DataRow k="Receipt" v={p.receipt ?? "—"} />
        <DataRow k="Payer" v={p.payerMasked ?? "—"} />
        <DataRow k="Failure reason" v={p.failureReason ?? "—"} mono={false} />
        <DataRow k="Created" v={formatDateTime(p.createdAt)} />
        <DataRow k="Refunded so far" v={`${p.currency} ${fromMinor(refunded).toLocaleString("en-KE")}`} />
      </dl>

      {canVerify && (
        <form action={reverifyPaymentAction} className="mt-8">
          <input type="hidden" name="id" value={p.id} />
          <Button type="submit" variant="outline">Re-check with provider</Button>
          <p className="mt-2 max-w-prose text-xs text-stone">Asks the provider directly. It cannot force a result: a failed payment stays failed unless the provider reports a genuine, matching success.</p>
        </form>
      )}

      <section className="mt-12" aria-label="History">
        <h2 className="font-mono text-label uppercase tracking-wider text-stone">History</h2>
        <ol className="mt-4 border-l border-ink/20 pl-5 space-y-4">
          {events.map((e) => (
            <li key={e.id}><p className="text-sm"><span className="font-mono text-xs">{e.fromStatus ?? "—"} → {e.toStatus}</span> <span className="text-stone">· {e.source}</span></p><p className="text-xs text-stone">{formatDateTime(e.createdAt)}</p>{e.detail && <p className="mt-1 break-words font-mono text-[.7rem] text-stone">{e.detail}</p>}</li>
          ))}
        </ol>
      </section>

      <section className="mt-12" aria-label="Refunds">
        <h2 className="font-mono text-label uppercase tracking-wider text-stone">Refunds</h2>
        {refs.length === 0 ? <p className="mt-3 text-sm text-stone">No refunds recorded.</p> : <ul className="mt-3 space-y-2 text-sm">{refs.map((r) => <li key={r.id}>{p.currency} {fromMinor(r.amountMinor).toLocaleString("en-KE")} · {r.reason} <span className="text-xs text-stone">({formatDateTime(r.createdAt)})</span></li>)}</ul>}
        {canRefund ? (
          <form action={recordRefundAction} className="mt-6 grid max-w-sm gap-3">
            <input type="hidden" name="id" value={p.id} />
            <Alert tone="info">This records a refund you have already paid out to the customer. It does not send money. Automatic provider refunds are not connected yet.</Alert>
            <label className="text-xs text-stone">Amount ({p.currency})<input name="amount" type="number" min="1" step="1" required className="mt-1 block w-full rounded border border-ink/20 bg-surface px-3 py-2 text-sm text-ink" /></label>
            <label className="text-xs text-stone">Reason<input name="reason" required minLength={5} maxLength={500} className="mt-1 block w-full rounded border border-ink/20 bg-surface px-3 py-2 text-sm text-ink" /></label>
            <label className="text-xs text-stone">Provider reference (optional)<input name="providerRef" maxLength={100} className="mt-1 block w-full rounded border border-ink/20 bg-surface px-3 py-2 text-sm text-ink" /></label>
            <Button type="submit">Record refund</Button>
          </form>
        ) : p.status === "SUCCEEDED" && <p className="mt-3 text-xs text-stone">Recording refunds needs the refund permission (super admin).</p>}
      </section>
    </div>
  );
}
