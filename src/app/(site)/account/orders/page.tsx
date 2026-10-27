import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { db } from "@/db/client";
import { orders } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatUSD, formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "My Orders | Mkenya Asili" };

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const userOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt));

  return (
    <Container className="py-8 md:py-12">
      <header className="mb-8">
        <h1 className="font-display text-3xl">My Orders</h1>
        <p className="mt-2 text-stone">View your order history</p>
      </header>

      {userOrders.length === 0 ? (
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
        <div className="space-y-4">
          {userOrders.map((order: any) => (
            <Link
              key={order.id}
              href={`/account/orders/${order.id}`}
              className="block rounded-[3px] border border-ink/15 bg-bone p-6 hover:border-brand"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-sm">Order #{order.id.slice(0, 8)}</p>
                  <p className="mt-1 text-sm text-stone">{formatDate(order.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{formatUSD(order.totalAmount)}</p>
                  <p className="mt-1 text-sm text-stone">{order.status}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </Container>
  );
}
