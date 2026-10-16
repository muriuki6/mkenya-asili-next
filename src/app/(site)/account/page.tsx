import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { getUserOrders, getUserOwnedBracelets, getRewardsSummary, tierFor } from "@/lib/queries/account";
import { Swatch } from "@/components/ui/Swatch";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { formatUSD, formatDate } from "@/lib/money";
import { PassportCard } from "@/components/account/PassportCard";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountOverviewPage() {
  const user = await requireUser("/account");
  const [{ orders }, bracelets, rewards] = await Promise.all([
    getUserOrders(user.id, 1, 3),
    getUserOwnedBracelets(user.id),
    getRewardsSummary(user.id)
  ]);

  const tier = tierFor(rewards.earnedPoints);

  return (
    <div>
      <PassportCard user={user} ownedCount={bracelets.length} />

      <div className="mt-8 grid sm:grid-cols-3 gap-4">
        <div className="rounded-[3px] border border-ink/15 bg-bone p-5">
          <p className="text-xs uppercase tracking-wide text-stone">Bracelets owned</p>
          <p className="mt-1 text-3xl font-bold">{bracelets.length}</p>
        </div>
        <div className="rounded-[3px] border border-ink/15 bg-bone p-5">
          <p className="text-xs uppercase tracking-wide text-stone">Asili Circle</p>
          <p className="mt-1 text-3xl font-bold">{rewards.earnedPoints} pts</p>
          <p className="text-xs text-stone mt-0.5">{tier.name} tier</p>
        </div>
        <div className="rounded-[3px] border border-ink/15 bg-bone p-5">
          <p className="text-xs uppercase tracking-wide text-stone">Membership</p>
          <p className="mt-1 text-lg font-semibold">{rewards.isMember ? "Member" : "Not joined"}</p>
          {!rewards.isMember && (
            <Link href="/circle" className="text-xs text-brand font-semibold">Join the Circle &rarr;</Link>
          )}
        </div>
      </div>

      {bracelets.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl">Your bracelets</h2>
          <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {bracelets.map((b) => (
              <Link
                key={b.code}
                href={`/bracelet/${b.code}`}
                className="flex items-center gap-3 rounded-[3px] border border-ink/15 bg-bone p-3 hover:shadow-md"
              >
                <Swatch colors={b.designColors} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold truncate">{b.designName}</p>
                  <p className="text-xs text-stone">{b.code}</p>
                </div>
                <Badge tone={b.status === "ACTIVATED" ? "brand" : "ink"}>
                  {b.status === "ACTIVATED" ? "Activated" : "Not yet activated"}
                </Badge>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">Recent orders</h2>
          <Link href="/account/orders" className="text-sm text-brand font-semibold">View all</Link>
        </div>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-stone">
            No orders yet. <LinkButton href="/shop" variant="outline" size="sm" className="ml-1">Browse the shop</LinkButton>
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/15 border-y border-ink/15">
            {orders.map((o) => (
              <li key={o.id} className="py-3 flex items-center justify-between">
                <div>
                  <Link href={`/account/orders/${o.id}`} className="font-semibold hover:text-brand">
                    Order #{o.id.slice(0, 8)}
                  </Link>
                  <p className="text-xs text-stone">{formatDate(o.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatUSD(o.totalAmount)}</p>
                  <Badge tone="brand">{o.status}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
