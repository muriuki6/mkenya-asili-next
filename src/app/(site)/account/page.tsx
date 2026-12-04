import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import { getUserOrders, getUserOwnedBracelets, getRewardsSummary, tierFor } from "@/lib/queries/account";
import { getProfileRow } from "@/lib/queries/profile";
import { Swatch } from "@/components/ui/Swatch";
import { Badge } from "@/components/ui/Badge";
import { BeadRing } from "@/components/account/BeadRing";
import { PassportCard } from "@/components/account/PassportCard";
import { AccountHeading, ACARD, AIcon, IconBadge, PILL_SOLID, PILL_OUTLINE } from "@/components/account/AccountBits";
import { formatUSD, formatKes, usdToKes, USD_TO_KES_RATE, formatDate } from "@/lib/money";
import { ringBeads } from "@/lib/bead-ring";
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
  const beads = ringBeads(bracelets.map((b) => b.designColors));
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

  const firstName = (profile.displayName || profile.name).split(" ")[0];

  return (
    <div className="space-y-5">
      <AccountHeading eyebrow="Your account" title={<>Welcome back, {firstName}!</>} lede="Here’s what’s happening with your account." />

      <PassportCard profile={profile} braceletBeads={beads} ownedCount={bracelets.length} points={rewards.earnedPoints} />

      <dl className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className={`${ACARD} flex items-start gap-4 px-5 py-4`}>
          <AIcon name="bag" size={38} strokeWidth={1.5} className="mt-0.5 text-brand" />
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <dt className="text-[0.9375rem] text-ink/80">Pieces Owned</dt>
            <dd className="font-display text-[1.75rem] font-semibold leading-tight text-ink lining-nums">{bracelets.length}</dd>
            <p className="text-[0.875rem] text-stone">
              {bracelets.length === 0 ? "None yet" : `${activated} activated, ${bracelets.length - activated} waiting`}
            </p>
          </div>
        </div>
        <div className={`${ACARD} flex items-start gap-4 px-5 py-4`}>
          <AIcon name="star" size={38} strokeWidth={1.5} className="mt-0.5 text-brand" />
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <dt className="text-[0.9375rem] text-ink/80">Circle Points</dt>
            <dd className="font-display text-[1.75rem] font-semibold leading-tight text-ink lining-nums">{rewards.earnedPoints}</dd>
            <p className="text-[0.875rem] text-stone">
              {tier.name}
              {tier.next ? `, ${tier.next - rewards.earnedPoints} to the next tier` : ""}
            </p>
          </div>
        </div>
        <div className={`${ACARD} flex items-start gap-4 px-5 py-4 sm:col-span-2 lg:col-span-1`}>
          <AIcon name="crown" size={38} strokeWidth={1.5} className="mt-0.5 text-brand" />
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <dt className="text-[0.9375rem] text-ink/80">Membership</dt>
            <dd className="font-display text-[1.5rem] font-semibold leading-tight text-ink">{rewards.isMember ? "Member" : "Not joined"}</dd>
            {rewards.isMember ? (
              <p className="text-[0.875rem] text-stone">Since {rewards.joinedAt ? formatDate(rewards.joinedAt) : "you joined"}</p>
            ) : (
              <Link href="/circle" className="inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-brand-deep underline underline-offset-4">
                Join the Circle
                <AIcon name="arrow" size={16} />
              </Link>
            )}
          </div>
        </div>
      </dl>

      {completeness.percent < 100 && (
        <section aria-labelledby="completeness" className="rounded-[1.25rem] bg-brand-tint/50 px-5 py-4 ring-1 ring-brand/10">
          <div className="grid gap-x-8 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:items-center">
            <div className="min-w-0">
              <h2 id="completeness" className="flex items-center gap-3 font-display lining-nums text-[1.25rem] font-semibold leading-tight text-ink">
                <AIcon name="shield" size={30} strokeWidth={1.6} className="text-brand" />
                <span className="min-w-0">Your passport is {completeness.percent}% complete</span>
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {completeness.steps.map((s) => (
                  <li key={s.key}>
                    {s.done ? (
                      <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-3.5 text-[0.875rem] text-stone ring-1 ring-ink/10">
                        <span aria-hidden="true" className="grid h-[18px] w-[18px] place-items-center rounded-full bg-brand text-white">
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m2.500 6.200 2.400 2.300 4.600-5" /></svg>
                        </span>
                        {s.label}
                        <span className="sr-only"> done</span>
                      </span>
                    ) : (
                      <Link
                        href="/account/settings#profile"
                        className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-3.5 text-[0.875rem] font-medium text-ink ring-1 ring-ink/10 transition-colors hover:text-brand-deep hover:ring-brand/40"
                      >
                        <span aria-hidden="true" className="h-[18px] w-[18px] rounded-full border-[1.5px] border-ink/35" />
                        {s.prompt}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <div
                  className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white"
                  role="progressbar"
                  aria-label="Passport completion"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={completeness.percent}
                >
                  <div className="h-full rounded-full bg-brand" style={{ width: `${completeness.percent}%` }} />
                </div>
                <span className="font-semibold tabular-nums text-brand-deep underline underline-offset-4">{completeness.percent}%</span>
              </div>
              <p className="mt-1.5 text-[0.8125rem] text-stone lg:text-right">Complete your passport to unlock more features.</p>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="bracelets" className={`${ACARD} p-5`}>
        <h2 id="bracelets" className="font-display text-[1.25rem] font-semibold text-ink">Your bracelets</h2>
        {bracelets.length === 0 ? (
          <div className="mt-3 flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <BeadRing beads={[]} size={84} className="text-brand/60" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-[1.125rem] font-semibold text-ink">Your ring is empty</p>
              <p className="mt-1 max-w-measure text-[0.9375rem] text-stone">
                Every bracelet you own adds its colours to the pattern around your photo. Each one is a one-off, made by a named artisan.
              </p>
            </div>
            <Link href="/shop" className={PILL_SOLID}>
              Browse the collection
              <AIcon name="arrow" size={17} />
            </Link>
          </div>
        ) : (
          <ul
            className={
              "-mx-5 mt-3 flex snap-x gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:overflow-visible sm:px-0 " +
              (bracelets.length === 1 ? "sm:max-w-md sm:grid-cols-1" : bracelets.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3")
            }
          >
            {bracelets.map((b) => (
              <li key={b.code} className="relative w-[17rem] flex-none snap-start sm:w-auto">
                <div className="flex h-full items-center gap-3.5 rounded-[1rem] bg-white p-3.5 ring-1 ring-ink/10">
                  <Link href={`/bracelet/${b.code}`} tabIndex={-1} aria-hidden="true" className="flex-none">
                    <Swatch colors={b.designColors} size={64} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link href={`/bracelet/${b.code}`} className="block hover:text-brand-deep">
                      <span className="block [overflow-wrap:anywhere] font-display text-[1.0625rem] font-semibold leading-tight">{b.designName}</span>
                      <span className="block font-mono text-meta text-stone">{b.code}</span>
                    </Link>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone={b.status === "ACTIVATED" ? "brand" : "ink"}>
                        {b.status === "ACTIVATED" ? "Activated" : "Not yet activated"}
                      </Badge>
                      {b.status !== "ACTIVATED" && (
                        <Link href={`/bracelet/${b.code}`} className={`${PILL_SOLID} !min-h-[38px] !px-4 !text-[0.875rem]`}>Activate now</Link>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[1.2fr_1fr]">
        <section aria-labelledby="orders" className={`${ACARD} p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 id="orders" className="flex items-center gap-2.5 font-display text-[1.25rem] font-semibold text-ink">
              <AIcon name="cart" size={26} className="text-brand" />
              Recent orders
            </h2>
            <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-brand-deep underline underline-offset-4">
              View all
              <AIcon name="arrow" size={15} />
            </Link>
          </div>
          {orders.length === 0 ? (
            <div className="mt-3 flex items-start gap-4 rounded-[1rem] bg-brand-tint/40 p-4">
              <IconBadge name="box" size={52} iconSize={26} className="!bg-white" />
              <div className="min-w-0">
                <p className="font-display text-[1.0625rem] font-semibold text-ink">No orders yet</p>
                <p className="mt-0.5 text-[0.9375rem] text-stone">When you buy a piece it shows up here with its tracking and its passport.</p>
                <Link href="/shop" className={`${PILL_OUTLINE} mt-3 !min-h-[40px] !text-[0.875rem]`}>Browse the collection</Link>
              </div>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-ink/10">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 first:pt-1">
                  <div className="min-w-0">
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

        <section aria-labelledby="journey" className={`${ACARD} p-5`}>
          <h2 id="journey" className="flex items-center gap-2.5 font-display text-[1.25rem] font-semibold text-ink">
            <AIcon name="pin" size={26} className="text-brand" />
            Your journey
          </h2>
          <ol className="mt-3 border-l border-dashed border-brand/30 pl-6">
            {journey.map((j) => (
              <li key={j.key} className="relative pb-4 last:pb-0">
                <span aria-hidden="true" className="absolute -left-[1.9rem] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand ring-1 ring-brand/30" />
                <p className="text-[0.9375rem] font-medium leading-snug text-ink">{j.title}</p>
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
