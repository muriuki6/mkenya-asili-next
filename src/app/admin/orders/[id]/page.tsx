import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminOrderDetail } from "@/lib/queries/admin";
import { confirmArrangedPaymentAction, updateOrderStatusAction, updateOrderTrackingAction } from "@/lib/admin-actions/orders";
import { Chip } from "@/components/ui/SectionHeader";
import { DataRow } from "@/components/ui/Stat";
import { Alert } from "@/components/ui/Alert";
import { Field, Select } from "@/components/ui/Field";
import { Button, LinkButton } from "@/components/ui/Button";
import { formatUSD, formatKes, formatDate } from "@/lib/money";
import { requirePermission } from "@/lib/admin/actor";
import { paymentsForOrder } from "@/lib/payments/service";
import { fromMinor } from "@/lib/payments/money";
import { createReturnAction } from "@/lib/admin-actions/operations";
import { can } from "@/lib/admin/permissions";
import { Swatch } from "@/components/ui/Swatch";

export const metadata: Metadata = { title: "Admin · Order" };

const STATUS_TONE = {
  PENDING: "ink",
  PAID: "brand",
  FULFILLED: "neutral",
  CANCELLED: "danger"
} as const;

export default async function AdminOrderDetailPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { success?: string; error?: string };
}) {
  const actor = await requirePermission("orders.view", "/admin/orders");
  const data = await getAdminOrderDetail(params.id);
  if (!data) notFound();

  const { order, items, ledger, tracking } = data;
  const fmt = (n: number) => order.currency === "USD" ? formatUSD(n) : formatKes(n);
  const pays = await paymentsForOrder(order.id);
  const currentTrackingStatus = tracking[0]?.status ?? (order.paidAt ? "CONFIRMED" : "PENDING");
  const nextTrackingStatus = currentTrackingStatus === "SHIPPED" ? "DELIVERED" : currentTrackingStatus === "READY_FOR_DISPATCH" ? "SHIPPED" : currentTrackingStatus === "PROCESSING" ? "READY_FOR_DISPATCH" : "PROCESSING";
  const byBucket = { ARTISAN: 0, PLATFORM: 0, COMMUNITY: 0 } as Record<string, number>;
  for (const l of ledger) byBucket[l.bucket] = (byBucket[l.bucket] ?? 0) + l.amountUSD;

  return (
    <div>
      <p className="font-mono text-label uppercase tracking-wider text-stone">
        <Link href="/admin/orders" className="transition-colors hover:text-ink">
          Orders
        </Link>
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-4 border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">{order.orderRef ?? `#${order.id.slice(0, 8)}`}</h1>
        <Chip tone={STATUS_TONE[order.status as keyof typeof STATUS_TONE] ?? "neutral"}>
          {order.status}
        </Chip>
      </div>

      {searchParams.error && (
        <div className="mt-6 max-w-prose">
          <Alert tone="error">{searchParams.error}</Alert>
        </div>
      )}
      {searchParams.success && (
        <div className="mt-6 max-w-prose">
          <Alert tone="success">Status updated.</Alert>
        </div>
      )}

      <div className="mt-10 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <section aria-label="Order">
          <h2 className="font-mono text-label uppercase tracking-wider text-stone">Order</h2>
          <dl className="mt-5 border-t border-ink/15">
            <DataRow k="Placed" v={formatDate(order.createdAt)} />
            {order.subtotalAmount !== null && <DataRow k="Items" v={fmt(order.subtotalAmount)} />}
            {order.discountAmount > 0 && <DataRow k={`Discount${order.discountCode ? ` (${order.discountCode})` : ""}`} v={`−${fmt(order.discountAmount)}`} />}
            {order.shippingMethodName && <DataRow k={`Delivery · ${order.shippingMethodName}`} v={fmt(order.shippingAmount)} />}
            {order.taxAmount > 0 && <DataRow k="Tax" v={fmt(order.taxAmount)} />}
            <DataRow k="Total" v={fmt(order.totalAmount)} />
            <DataRow k="Currency" v={order.currency} />
            <DataRow k="Customer" v={order.customerName} mono={false} />
            <DataRow k="Email" v={order.customerEmail} mono={false} />
            {order.customerPhone && <DataRow k="Phone" v={order.customerPhone} mono={false} />}
          </dl>

          <h3 className="mt-10 font-mono text-label uppercase tracking-wider text-stone">
            Ship to
          </h3>
          <address className="mt-4 not-italic text-[0.9375rem] leading-relaxed text-ink">
            {order.shippingName}
            <br />
            {order.shippingLine1}
            <br />
            {order.shippingCity}
            <br />
            {order.shippingCounty && <>{order.shippingCounty}<br /></>}
            {order.shippingCountry}
            {order.shippingInstructions && <><br /><span className="text-stone">Instructions: {order.shippingInstructions}</span></>}
          </address>
        </section>

        <section aria-label="Change status">
          <h2 className="font-mono text-label uppercase tracking-wider text-stone">Status</h2>
          <form action={updateOrderStatusAction} className="mt-5 max-w-sm">
            <input type="hidden" name="id" value={order.id} />
            <Field label="Order status" htmlFor="status">
              <Select id="status" name="status" defaultValue={order.status}>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
                <option value="FULFILLED">Fulfilled</option>
                <option value="CANCELLED">Cancelled</option>
              </Select>
            </Field>
            <div className="mt-5">
              <Button type="submit">Update status</Button>
            </div>
          </form>

          <h3 className="mt-10 font-mono text-label uppercase tracking-wider text-stone">Payments</h3>
          {pays.length === 0 ? (
            <>
              <p className="mt-4 text-sm text-stone">{order.paidAt ? "Payment was confirmed by the team." : "Awaiting payment confirmation. No online transaction is recorded."}</p>
              {!order.paidAt && (order.status === "PENDING" || order.status === "PAID") && can(actor.roles, "orders.update") && <form action={confirmArrangedPaymentAction} className="mt-4 rounded-xl border border-ink/10 bg-bone p-4"><input type="hidden" name="id" value={order.id} /><p className="mb-3 text-sm text-stone">Use this after the team verifies an arranged payment. This records confirmation; it does not collect money.</p><Button type="submit" variant="outline">Confirm arranged payment</Button></form>}
            </>
          ) : (
            <ul className="mt-4 space-y-2 text-sm">
              {pays.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/payments/${p.id}`} className="text-brand underline underline-offset-4">{p.method === "MPESA" ? "M-Pesa" : "Card"} · {p.status}</Link>{" "}
                  <span className="text-stone">{p.currency} {fromMinor(p.amountMinor).toLocaleString("en-KE")}</span>
                </li>
              ))}
            </ul>
          )}

          <h3 className="mt-10 font-mono text-label uppercase tracking-wider text-stone">Dispatch progress</h3>
          <ol className="mt-4 space-y-3 border-l border-ink/15 pl-4 text-sm">
            {tracking.map((event) => <li key={event.id}><p className="font-medium">{event.status}</p><p className="text-stone">{formatDate(event.createdAt)}{event.notes ? ` · ${event.notes}` : ""}</p>{(event.carrier || event.trackingNumber) && <p className="text-stone">{[event.carrier, event.trackingNumber].filter(Boolean).join(" · ")}</p>}</li>)}
          </ol>
          {order.paidAt && order.status !== "CANCELLED" && order.status !== "FULFILLED" && (
            <form action={updateOrderTrackingAction} className="mt-5 max-w-sm space-y-4 rounded-xl border border-ink/10 bg-bone p-4">
              <input type="hidden" name="id" value={order.id} />
              <Field label="Next fulfilment step" htmlFor="tracking-status"><Select id="tracking-status" name="status" defaultValue={nextTrackingStatus}><option value={nextTrackingStatus}>{nextTrackingStatus.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}</option></Select></Field>
              <Field label="Carrier" htmlFor="carrier"><input id="carrier" name="carrier" maxLength={100} className="min-h-[46px] w-full rounded-[10px] border border-ink/20 bg-white px-3.5" /></Field>
              <Field label="Tracking reference" htmlFor="trackingNumber"><input id="trackingNumber" name="trackingNumber" maxLength={120} className="min-h-[46px] w-full rounded-[10px] border border-ink/20 bg-white px-3.5" /></Field>
              <Field label="Note" htmlFor="tracking-notes"><input id="tracking-notes" name="notes" maxLength={500} className="min-h-[46px] w-full rounded-[10px] border border-ink/20 bg-white px-3.5" /></Field>
              <Button type="submit">Save dispatch update</Button>
            </form>
          )}

          <h3 className="mt-10 font-mono text-label uppercase tracking-wider text-stone">
            Ledger split
          </h3>
          <dl className="mt-4 border-t border-ink/15">
            {(["ARTISAN", "PLATFORM", "COMMUNITY"] as const).map((b) => (
              <DataRow
                key={b}
                k={b === "ARTISAN" ? "Maker" : b === "PLATFORM" ? "Platform" : "Community"}
                v={formatUSD(byBucket[b] ?? 0)}
              />
            ))}
          </dl>
        </section>
      </div>

      {/* ── Items ── */}
      <section aria-label="Items" className="mt-14">
        <h2 className="font-mono text-label uppercase tracking-wider text-stone">Items</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Items in this order</caption>
            <thead>
              <tr className="border-b border-ink/25">
                {["Piece", "Code", "Unit price"].map((h, i) => (
                  <th
                    key={h}
                    scope="col"
                    className={`py-3 font-mono text-label font-normal uppercase tracking-wider text-stone ${i < 2 ? "pr-6" : "text-right"}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} className="border-b border-ink/12">
                  <td className="py-4 pr-6"><div className="flex items-center gap-3"><Swatch colors={it.colors} size={40} beads={16} label={`${it.designName} colourway`} />
                    <Link
                      href={`/shop/${it.braceletCode}`}
                      className="text-[0.9375rem] text-ink transition-colors hover:text-brand"
                    >
                      {it.designName}
                    </Link>
                  </div>
                  </td>
                  <td className="py-4 pr-6 font-mono text-[0.8125rem] tracking-wide text-stone">
                    {it.braceletCode}
                  </td>
                  <td className="py-4 text-right tabular-nums text-[0.9375rem] text-ink">
                    {order.currency === "USD" ? formatUSD(it.unitPrice) : formatKes(it.unitPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {can(actor.roles, "returns.manage") && (order.status === "PAID" || order.status === "FULFILLED") && (
          <form action={createReturnAction} className="mt-10 max-w-xl space-y-3 rounded-2xl border border-ink/12 bg-white p-5">
            <h3 className="font-mono text-label uppercase tracking-wider text-stone">Record a return or exchange</h3>
            <input type="hidden" name="orderId" value={order.id} />
            <select name="orderItemId" required className="block min-h-[44px] w-full rounded-[10px] border border-ink/20 px-3">
              {items.map((it) => <option key={it.id} value={it.id}>{it.designName} · {it.braceletCode}</option>)}
            </select>
            <select name="kind" className="block min-h-[44px] w-full rounded-[10px] border border-ink/20 px-3"><option value="RETURN">Return</option><option value="EXCHANGE">Exchange</option></select>
            <textarea name="reason" required minLength={3} maxLength={500} rows={2} placeholder="Reason, in the customer’s or your words" className="block w-full rounded-[10px] border border-ink/20 px-3 py-2" />
            <button className="rounded-full bg-brand-deep px-5 py-2.5 text-sm font-semibold text-bone">Record</button>
          </form>
        )}

        <div className="mt-10">
          <LinkButton href="/admin/orders" variant="outline">
            Back to orders
          </LinkButton>
        </div>
      </section>
    </div>
  );
}
