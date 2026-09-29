import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { getOrderDetail } from "@/lib/queries/account";
import { Swatch } from "@/components/ui/Swatch";
import { Badge } from "@/components/ui/Badge";
import { formatUSD, formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "Order detail" };

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const user = await requireUser(`/account/orders/${params.id}`);
  const detail = await getOrderDetail(params.id, user.id);
  if (!detail) notFound();

  const { order, items } = detail;

  return (
    <div className="max-w-2xl">
      <p className="text-xs text-stone">
        <Link href="/account/orders" className="hover:text-moss">Orders</Link>
        <span className="mx-1.5">/</span>
        Order #{order.id.slice(0, 8)}
      </p>
      <div className="mt-2 flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold">Order #{order.id.slice(0, 8)}</h1>
        <Badge tone="green">{order.status}</Badge>
      </div>
      <p className="text-sm text-stone mt-1">Placed {formatDate(order.createdAt)}</p>

      <div className="mt-6 grid sm:grid-cols-2 gap-6">
        <div>
          <h2 className="text-xs uppercase tracking-wide text-stone font-semibold">Shipping to</h2>
          <p className="mt-1 text-sm">
            {order.shippingName}
            <br />
            {order.shippingLine1}
            <br />
            {order.shippingCity}, {order.shippingCountry}
          </p>
        </div>
        <div>
          <h2 className="text-xs uppercase tracking-wide text-stone font-semibold">Payment</h2>
          <p className="mt-1 text-sm">
            {formatUSD(order.totalAmount)} &middot; {order.currency}
          </p>
        </div>
      </div>

      <h2 className="mt-8 font-display text-xl">Items</h2>
      <ul className="mt-3 divide-y divide-ink/15 border-y border-ink/15">
        {items.map((item) => (
          <li key={item.id} className="py-4 flex items-center gap-4">
            <Swatch colors={item.designColors} size={48} />
            <div className="flex-1 min-w-0">
              <Link href={`/bracelet/${item.braceletCode}`} className="font-semibold hover:text-moss">
                {item.designName}
              </Link>
              <p className="text-xs text-stone">
                {item.braceletCode} &middot;{" "}
                {item.braceletStatus === "ACTIVATED" ? "Activated" : "Ready to activate — tap to begin"}
              </p>
            </div>
            <span className="font-semibold">{formatUSD(item.unitPrice)}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-sm text-stone">
        Open a bracelet&rsquo;s digital passport to meet the artisan, see its
        journey, and activate it.
      </p>
    </div>
  );
}
