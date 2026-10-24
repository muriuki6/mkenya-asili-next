import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/guard";
import { db } from "@/db/client";
import { orders, orderItems, bracelets, designs, payments } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { Container } from "@/components/ui/Container";
import { formatMoney, formatDate } from "@/lib/money";
import { PaymentPanel } from "@/components/account/PaymentPanel";

export const metadata: Metadata = { title: "Order Details | Mkenya Asili" };

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const user = await requireUser(`/account/orders/${params.id}`);
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, params.id), eq(orders.userId, user.id)))
    .limit(1);

  if (!order) notFound();

  const items = await db
    .select({
      id: orderItems.id,
      braceletId: orderItems.braceletId,
      unitPrice: orderItems.unitPrice,
      designName: designs.name,
      braceletCode: bracelets.code
    })
    .from(orderItems)
    .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
    .innerJoin(designs, eq(bracelets.designId, designs.id))
    .where(eq(orderItems.orderId, order.id));

  const [pay] = await db.select().from(payments).where(eq(payments.orderId, order.id)).orderBy(desc(payments.createdAt)).limit(1);

  return (
    <Container className="py-12 max-w-3xl">
      <header className="mb-8">
        <h1 className="font-display text-3xl">Order #{order.id.slice(0, 8)}</h1>
        <p className="mt-2 text-stone">Placed on {formatDate(order.createdAt)}</p>
      </header>

      {pay && (
        <PaymentPanel
          orderId={order.id}
          initial={{ orderStatus: order.status, paymentStatus: pay.status, method: pay.method, receipt: pay.receipt, failure: pay.failureReason }}
        />
      )}

      <div className="rounded-[3px] border border-ink/15 bg-bone p-6 mb-8">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-stone">Order status</dt>
            <dd className="font-medium">{order.status}</dd>
          </div>
          <div>
            <dt className="text-sm text-stone">Payment</dt>
            <dd className="font-medium">{pay ? `${pay.status}${pay.method ? ` · ${pay.method === "MPESA" ? "M-Pesa" : "Card"}` : ""}` : "Arranged directly"}</dd>
          </div>
          <div>
            <dt className="text-sm text-stone">Total</dt>
            <dd className="font-medium">
              {formatMoney(order.totalAmount, order.currency)}
              {order.subtotalAmount !== null && (order.shippingAmount > 0 || order.taxAmount > 0 || order.discountAmount > 0) && (
                <span className="mt-1 block text-xs font-normal text-stone">
                  Items {formatMoney(order.subtotalAmount, order.currency)}
                  {order.discountAmount > 0 && ` · Discount −${formatMoney(order.discountAmount, order.currency)}${order.discountCode ? ` (${order.discountCode})` : ""}`}
                  {order.shippingAmount > 0 && ` · Delivery ${formatMoney(order.shippingAmount, order.currency)}`}
                  {order.taxAmount > 0 && ` · Tax ${formatMoney(order.taxAmount, order.currency)}`}
                </span>
              )}
            </dd>
          </div>
          {order.shippingMethodName && (
            <div>
              <dt className="text-sm text-stone">Delivery method</dt>
              <dd className="font-medium">{order.shippingMethodName}</dd>
            </div>
          )}
          <div>
            <dt className="text-sm text-stone">Shipping</dt>
            <dd className="text-sm">
              {order.shippingName}<br />
              {order.shippingLine1}<br />
              {order.shippingCity}, {order.shippingCountry}
            </dd>
          </div>
        </dl>
      </div>

      <section>
        <h2 className="font-display text-xl mb-4">Items</h2>
        <ul className="divide-y divide-ink/10">
          {items.map((item: any) => (
            <li key={item.id} className="py-4 flex justify-between">
              <div>
                <p className="font-medium">{item.designName}</p>
                <p className="text-sm text-stone font-mono">{item.braceletCode}</p>
              </div>
              <p>{formatMoney(item.unitPrice, order.currency)}</p>
            </li>
          ))}
        </ul>
      </section>
    </Container>
  );
}
