import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import { getUserOrders, getUserOwnedBracelets, getRewardsSummary, tierFor } from "@/lib/queries/account";
import { getProfileRow } from "@/lib/queries/profile";
import { ProductImage } from "@/components/ui/ProductImage";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { PassportCard } from "@/components/account/PassportCard";
import { formatUSD, formatKes, usdToKes, USD_TO_KES_RATE, formatDate } from "@/lib/money";
import { profileCompleteness } from "@/lib/profile-meta";

export const metadata: Metadata = { title: "Your account" };

/** An order's total in the currency this person prefers to read. */
function showTotal(amount: number, orderCurrency: "USD" | "KES", preferred: "USD" | "KES") {
  if (orderCurrency === preferred) return preferred === "KES" ? formatKes(amount) : formatUSD(amount);
  return preferred === "KES" ? formatKes(usdToKes(amount)) : formatUSD(amount / USD_TO_KES_RATE);
}

export default async function AccountOverviewPage() {
  const user = await requireUser("/account");
  const [profile, { orders }, bracelets, rewards] = await Promise.all([
    getProfileRow(user.id),
    getUserOrders(user.id, 1, 3),
    getUserOwnedBracelets(user.id),
    getRewardsSummary(user.id)
  ]);
  if (!profile) redirect("/login");

  const preferred = profile.preferredCurrency ?? "USD";
  const tier = tierFor(rewards.earnedPoints);
  const activated = bracelets.filter((b) => b.status === "ACTIVATED").length;
  const completeness = profileCompleteness(profile);

  // The journey is the person's own history: what the Circle has recorded, then the day they arrived.
  const journey = [
    ...rewards.events
      .filter((e) => e.status === "EARNED")
      .map((e) => ({ key: e.id, title: e.label, note: `+${e.points} pts`, at: e.createdAt })),
    { key: "opened", title: "Passport opened", note: "Welcome to Mkenya Asili", at: profile.createdAt }
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 5);

  return (
    <div>
      <h2 className="mb-1 font-display text-[clamp(1.8rem,1.3rem+1.6vw,2.6rem)] leading-tight text-ink">
        Welcome back, {(profile.displayName || profile.name).split(" ")[0]}!
      </h2>
      <p className="mb-6 text-stone">Here’s what’s happening with your account.</p>
      <PassportCard profile={profile} ownedCount={bracelets.length} points={rewards.earnedPoints} />

      {/* One strip, three facts. Dotted dividers like the rest of the site, not three boxes. */}
      <dl className="mt-6 grid gap-4 sm:grid-cols-3 [&>div]:rounded-[18px] [&>div]:border [&>div]:border-[rgb(236_221_215)] [&>div]:bg-white [&>div]:shadow-[0_20px_40px_-34px_rgb(120_40_40/0.4)]">
        <div className="px-5 py-5">
          <dt className="font-mono text-label uppercase tracking-wider text-stone">Pieces owned</dt>
          <dd className="mt-1 font-display text-title-sm">{bracelets.length}</dd>
          <p className="text-meta text-stone">
            {bracelets.length === 0 ? "None yet" : `${activated} activated, ${bracelets.length - activated} waiting`}
          </p>
        </div>
        <div className="px-5 py-5">
          <dt className="font-mono text-label uppercase tracking-wider text-stone">Circle points</dt>
          <dd className="mt-1 font-display text-title-sm">{rewards.earnedPoints}</dd>
          <p className="text-meta text-stone">
            {tier.name}
            {tier.next ? `, ${tier.next - rewards.earnedPoints} to the next tier` : ""}
          </p>
        </div>
        <div className="px-5 py-5">
          <dt className="font-mono text-label uppercase tracking-wider text-stone">Membership</dt>
          <dd className="mt-1 font-display text-title-sm">{rewards.isMember ? "Member" : "Not joined"}</dd>
          {rewards.isMember ? (
            <p className="text-meta text-stone">Since {rewards.joinedAt ? formatDate(rewards.joinedAt) : "you joined"}</p>
          ) : (
            <Link href="/circle" className="text-meta font-semibold text-brand-deep underline underline-offset-4">
              Join the Circle
            </Link>
          )}
        </div>
      </dl>

      {completeness.percent < 100 && (
        <section aria-labelledby="completeness" className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="completeness" className="font-display text-title-sm">
              Your passport is {completeness.percent}% complete
            </h2>
            <p className="text-meta text-stone">Each step adds a bead.</p>
          </div>
          <ul className="mt-4 flex flex-wrap gap-2">
            {completeness.steps.map((s) => (
              <li key={s.key}>
                {s.done ? (
                  <span className="inline-flex min-h-[40px] items-center gap-2 border border-ink/15 px-3 text-[0.8125rem] text-stone">
                    <span aria-hidden="true" className="h-3 w-3 rounded-full bg-brand" />
                    {s.label}
                    <span className="sr-only"> done</span>
                  </span>
                ) : (
                  <Link
                    href="/account/settings#profile"
                    className="inline-flex min-h-[40px] items-center gap-2 border border-dashed border-ink/35 px-3 text-[0.8125rem] font-medium text-ink transition-colors hover:border-brand hover:text-brand-deep"
                  >
                    <span aria-hidden="true" className="h-3 w-3 rounded-full border border-ink/40" />
                    {s.prompt}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="bracelets" className="mt-12">
        <h2 id="bracelets" className="font-display text-title-sm">Your bracelets</h2>
        {bracelets.length === 0 ? (
          <div className="mt-4 flex flex-col items-center gap-4 border border-dashed border-ink/25 px-6 py-10 text-center sm:flex-row sm:text-left">
            <div className="grid h-24 w-24 shrink-0 place-items-center rounded-full border border-ink/15 font-display text-3xl text-stone" aria-hidden="true">{(profile.displayName || profile.name).charAt(0).toUpperCase()}</div>
            <div className="flex-1">
              <p className="font-display text-title-xs">No bracelets yet</p>
              <p className="mt-1 max-w-measure text-meta text-stone">
                Your bracelets will appear here after you add one to your account.
              </p>
            </div>
            <LinkButton href="/shop" variant="solid" size="sm">Browse the collection</LinkButton>
          </div>
        ) : (
          <ul className="-mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
            {bracelets.map((b) => (
              <li key={b.code} className="w-[17rem] flex-none snap-start sm:w-auto">
                <div className="flex h-full flex-col gap-4 border border-ink/15 bg-bone p-4">
                  <Link href={`/bracelet/${b.code}`} className="flex items-center gap-4 hover:text-brand-deep">
                    <ProductImage imageId={b.imageId} alt={`${b.designName} design`} placeholderSize="sm" className="h-[72px] w-[72px] shrink-0 rounded" />
                    <span className="min-w-0">
                      <span className="block truncate font-display text-title-xs">{b.designName}</span>
                      <span className="block font-mono text-meta text-stone">{b.code}</span>
                    </span>
                  </Link>
                  <div className="mt-auto flex items-center justify-between gap-3">
                    <Badge tone={b.status === "ACTIVATED" ? "brand" : "ink"}>
                      {b.status === "ACTIVATED" ? "Activated" : "Not yet activated"}
                    </Badge>
                    {b.status !== "ACTIVATED" && (
                      <LinkButton href={`/bracelet/${b.code}`} variant="solid" size="sm">Activate now</LinkButton>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="orders">
          <div className="flex items-center justify-between">
            <h2 id="orders" className="font-display text-title-sm">Recent orders</h2>
            <Link href="/account/orders" className="text-sm font-semibold text-brand-deep underline underline-offset-4">View all</Link>
          </div>
          {orders.length === 0 ? (
            <div className="mt-4 border border-dashed border-ink/25 px-6 py-8">
              <p className="font-display text-title-xs">No orders yet</p>
              <p className="mt-1 text-meta text-stone">When you buy a piece it shows up here with its tracking and its passport.</p>
              <LinkButton href="/shop" variant="outline" size="sm" className="mt-4">Browse the collection</LinkButton>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">
              {orders.map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <Link href={`/account/orders/${o.id}`} className="font-medium hover:text-brand-deep">
                      Order #{o.id.slice(0, 8)}
                    </Link>
                    <p className="text-meta text-stone">{formatDate(o.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{showTotal(o.totalAmount, o.currency, preferred)}</p>
                    <Badge tone={o.status === "CANCELLED" ? "danger" : "brand"}>{o.status}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="journey">
          <h2 id="journey" className="font-display text-title-sm">Your journey</h2>
          <ol className="mt-4 border-l border-dashed border-ink/30 pl-6">
            {journey.map((j) => (
              <li key={j.key} className="relative pb-6 last:pb-0">
                <span aria-hidden="true" className="absolute -left-[1.9rem] top-1.5 h-3 w-3 rounded-full border-2 border-bone bg-brand" />
                <p className="text-[0.9375rem] font-medium leading-snug">{j.title}</p>
                <p className="text-meta text-stone">
                  {formatDate(j.at)} · {j.note}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
