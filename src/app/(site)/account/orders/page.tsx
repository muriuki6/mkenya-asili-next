import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { db } from "@/db/client";
import { orders, orderItems, bracelets, designs, payments } from "@/db/schema";
import { eq, desc, inArray } from "drizzle-orm";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatUSD, formatKes, formatDate } from "@/lib/money";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import { AccountHeading } from "@/components/account/AccountBits";
import { OrdersList, type OrderRow } from "@/components/account/OrdersList";

export const metadata: Metadata = { title: "My Orders | Mkenya Asili" };

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt));

  const ids = userOrders.map((o) => o.id);
  const itemRows = ids.length
    ? await db
        .select({
          id: orderItems.id,
          orderId: orderItems.orderId,
          name: designs.name,
          slug: designs.slug,
          colors: designs.colors,
          code: bracelets.code
        })
        .from(orderItems)
        .innerJoin(bracelets, eq(orderItems.braceletId, bracelets.id))
        .innerJoin(designs, eq(bracelets.designId, designs.id))
        .where(inArray(orderItems.orderId, ids))
    : [];
  const payRows = ids.length
    ? await db.select().from(payments).where(inArray(payments.orderId, ids)).orderBy(desc(payments.createdAt))
    : [];
  const images = await getPrimaryImagesBySlug(Array.from(new Set(itemRows.map((r) => r.slug))));

  // The newest payment for each order, as already recorded.
  const latestPay = new Map<string, string>();
  for (const p of payRows) if (!latestPay.has(p.orderId)) latestPay.set(p.orderId, p.status);

  const rows: OrderRow[] = userOrders.map((o) => ({
    id: o.id,
    number: `#${o.id.slice(0, 8)}`,
    dateLabel: formatDate(o.createdAt),
    totalLabel: o.currency === "KES" ? formatKes(o.totalAmount) : formatUSD(o.totalAmount),
    status: o.status,
    payment: latestPay.get(o.id) ?? null,
    items: itemRows
      .filter((r) => r.orderId === o.id)
      .map((r) => ({ key: r.id, name: r.name, code: r.code, image: images.get(r.slug)?.id ?? null, colors: r.colors }))
  }));

  return (
    <div className="space-y-5">
      <AccountHeading title="My Orders" lede="View your order history" />
      {rows.length === 0 ? (
        <EmptyState
          title="No orders yet"
          body="Your purchases will appear here once you place an order."
          action={
            <Link href="/shop" className="hit-link text-brand underline underline-offset-4">
              Browse the Collection
            </Link>
          }
        />
      ) : (
        <OrdersList orders={rows} />
      )}
    </div>
  );
}
