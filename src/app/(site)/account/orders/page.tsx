import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { getUserOrders } from "@/lib/queries/account";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Pagination } from "@/components/ui/Pagination";
import { formatUSD, formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "Your orders" };

export default async function OrdersPage({
  searchParams
}: {
  searchParams: { page?: string };
}) {
  const user = await requireUser("/account/orders");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const { orders, totalPages } = await getUserOrders(user.id, page);

  return (
    <div>
      <h1 className="text-3xl font-bold">Your orders</h1>

      {orders.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No orders yet"
            body="When you buy a bracelet, it will show up here."
            action={<LinkButton href="/shop" variant="solid">Browse the shop</LinkButton>}
          />
        </div>
      ) : (
        <>
          <ul className="mt-6 divide-y divide-ink/15 border-y border-ink/15">
            {orders.map((o) => (
              <li key={o.id} className="py-4 flex items-center justify-between">
                <div>
                  <Link href={`/account/orders/${o.id}`} className="font-semibold hover:text-moss">
                    Order #{o.id.slice(0, 8)}
                  </Link>
                  <p className="text-xs text-stone mt-0.5">
                    {formatDate(o.createdAt)} &middot; {o.shippingCity}, {o.shippingCountry}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatUSD(o.totalAmount)}</p>
                  <Badge tone="green">{o.status}</Badge>
                </div>
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={totalPages} basePath="/account/orders" />
        </>
      )}
    </div>
  );
}
