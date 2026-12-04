import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getRewardsSummary, tierFor } from "@/lib/queries/account";
import { joinCircleAction } from "@/lib/auth-actions";
import { Chip } from "@/components/ui/SectionHeader";
import { Badge } from "@/components/ui/Badge";
import { Container, Section } from "@/components/ui/Container";
import { Photo } from "@/components/media/Photo";
import { CtaLink } from "@/components/ui/Button";
import { PillCta } from "@/components/home/PillCta";
import { CARD, FlankedEyebrow, JoinPill } from "@/components/circle/CircleBits";
import { NoFeeLine, RecordLine, TicketLine, NoSaleLine, TapLine, ShareLine, UserPlusLine, TierEmblem } from "@/components/circle/CircleGlyphs";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = {
  title: "Asili Circle",
  description:
    "Belong to the people who carry Kenyan culture. Points for the first tap, for sharing a passport, and for bringing someone new."
};

const TIERS = [
  { name: "Bronze", min: 0, rings: 1, perk: "Basic rewards and welcome discount" },
  { name: "Silver", min: 500, rings: 2, perk: "Early access and exclusive designs" },
  { name: "Gold", min: 1000, rings: 3, perk: "VIP benefits and cultural experiences" },
  { name: "Heritage", min: 2000, rings: 4, perk: "Artisan visits and special events" }
];

/** What membership is, said only with what this page and the account already state. */
const MEMBERSHIP_FACTS = [
  { Icon: NoFeeLine, title: "Costs nothing", text: "Membership is voluntary and free. Leave any time." },
  { Icon: RecordLine, title: "A record, not a list", text: "Points are recorded against your account, not a mailing list." },
  { Icon: TicketLine, title: "Spent on early access", text: "Points can be spent on early access." },
  { Icon: NoSaleLine, title: "Never for sale", text: "Points are not for sale and not redeemable for money." }
];

const EARN_ICONS = [TapLine, ShareLine, UserPlusLine];

/** What the platform actually pays out for, as implemented. */
const WAYS_TO_EARN = [
  { name: "First tap", how: "Activate a bracelet you own for the first time.", points: 100 },
  { name: "Share your story", how: "Share your bracelet's passport link.", points: 50 },
  { name: "Refer a friend", how: "Bring someone new to Mkenya Asili.", points: 100 }
];

export default async function CirclePage() {
  const user = await getCurrentUser();
  const rewards = user ? await getRewardsSummary(user.id) : null;
  const points = rewards?.earnedPoints ?? 0;
  const tier = tierFor(points);

  // `tierFor` returns the tier's name and the *threshold* of the next one, so the
  // name and the floor of the current tier come from the table above.
  const tierIndex = Math.max(
    0,
    TIERS.findIndex((t) => t.name === tier.name)
  );
  const tierMin = TIERS[tierIndex]?.min ?? 0;
  const nextTier = tier.next === null ? null : TIERS.find((t) => t.min === tier.next) ?? null;
  const pointsToNext = tier.next === null ? 0 : tier.next - points;

  return (
    <>
      {/* ── Hero: light, the portrait on the right ── */}
      <header className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-[62%] lg:block">
          <Photo
            name="hero-sunset-woman"
            ratio="panorama"
            priority
            sizes="62vw"
            className="!h-full !w-full !aspect-auto"
            imgClassName="object-cover object-right"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#fff_0%,rgb(255_255_255/0.8)_22%,rgb(255_255_255/0.22)_48%,transparent_68%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,#fff_0%,transparent_12%)]" />
        </div>

        <Container className="py-8 sm:py-10 lg:flex lg:min-h-[27rem] lg:items-center lg:py-12">
          <div className="min-w-0 max-w-[40rem]">
            <FlankedEyebrow>The Circle</FlankedEyebrow>
            <h1 className="mt-4 [overflow-wrap:anywhere] font-display text-[clamp(2.2rem,1.2rem+4.4vw,4.1rem)] font-semibold leading-[1] tracking-[-0.02em] text-ink">
              The people who carry <span className="italic text-brand">Kenyan culture.</span>
            </h1>
            <p className="mt-4 max-w-[34rem] text-[1.0625rem] leading-relaxed text-ink/85">
              Membership is voluntary and costs nothing. Points are earned by activating a bracelet, by sharing a passport, and by bringing someone new &mdash; and they are recorded against your account, not a mailing list.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              {!user ? (
                <>
                  <PillCta href="/login?next=/circle">Sign in to join</PillCta>
                  <PillCta href="/register" variant="outline">Create an account</PillCta>
                </>
              ) : !rewards?.isMember ? (
                <form action={joinCircleAction}>
                  <JoinPill>Join Asili Circle</JoinPill>
                </form>
              ) : null}
            </div>

            <p className="mt-4 font-mono text-label uppercase tracking-wider text-brand-deep [overflow-wrap:anywhere]">
              {user && rewards?.isMember ? (
                <>
                  {tier.name} tier &middot; member since {rewards.joinedAt ? formatDate(rewards.joinedAt) : "—"}
                </>
              ) : (
                <>Four tiers &middot; no fee &middot; leave any time</>
              )}
            </p>
          </div>
        </Container>

        {/* Below lg the portrait sits under the words instead of behind them. */}
        <Container className="pb-5 lg:hidden">
          <div aria-hidden="true" className="relative aspect-[2/1] overflow-hidden rounded-[1.25rem] sm:aspect-[5/2]">
            <Photo
              name="hero-sunset-woman"
              ratio="panorama"
              sizes="(min-width: 640px) 90vw, 100vw"
              className="!h-full !w-full !aspect-auto"
              imgClassName="object-cover object-right"
            />
          </div>
        </Container>
      </header>

      {/* ── Signed-in member ── */}
      {user && rewards?.isMember && (
        <Section space="tight" className="!py-5 sm:!py-7 lg:!py-9">
          <Container>
            <div className={`${CARD} grid gap-12 p-6 sm:p-9 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:p-12`}>
              <section aria-label="Your standing" className="min-w-0">
                <h2 className="font-mono text-label uppercase tracking-wider text-stone">
                  Your standing
                </h2>

                <p className="mt-6 font-display text-[clamp(3rem,2rem+3.6vw,4.5rem)] leading-none tabular-nums text-ink">
                  {points}
                </p>
                <p className="mt-2 font-mono text-label uppercase tracking-wider text-brand">
                  points earned
                </p>

                <div className="mt-9 flex flex-wrap items-center gap-3">
                  <Chip tone="brand">{tier.name}</Chip>
                  {nextTier && (
                    <span className="text-[0.9375rem] text-stone">
                      {pointsToNext} {pointsToNext === 1 ? "point" : "points"} to {nextTier.name}
                    </span>
                  )}
                </div>

                {/* Progress is shown as a bar and as words, never the bar alone. */}
                {nextTier && (
                  <div className="mt-7">
                    <div
                      role="progressbar"
                      aria-valuenow={points}
                      aria-valuemin={tierMin}
                      aria-valuemax={tier.next!}
                      aria-label={`Progress to ${nextTier.name}`}
                      className="h-1.5 w-full bg-ink/10"
                    >
                      <div
                        className="h-full bg-brand transition-[width] duration-500 ease-editorial"
                        style={{
                          width: `${Math.min(100, Math.max(0, ((points - tierMin) / (tier.next! - tierMin)) * 100))}%`
                        }}
                      />
                    </div>
                    <p className="mt-3 font-mono text-label tabular-nums tracking-wider text-stone">
                      {tierMin.toLocaleString()} &rarr; {tier.next!.toLocaleString()} pts
                    </p>
                  </div>
                )}

                <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4 border-t border-ink/15 pt-7">
                  <CtaLink href="/account">Your account</CtaLink>
                  <CtaLink href="/passports">Your passports</CtaLink>
                </div>
              </section>

              <section aria-label="Recent points" className="min-w-0">
                <h2 className="font-mono text-label uppercase tracking-wider text-stone">
                  Recent activity
                </h2>
                {rewards.events.length === 0 ? (
                  <p className="mt-6 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                    No points yet. The first one is 100 points for tapping a bracelet you own — open a
                    passport and activate it.
                  </p>
                ) : (
                  <ul className="mt-6 border-t border-ink/15">
                    {rewards.events.slice(0, 8).map((e) => (
                      <li
                        key={e.id}
                        className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-ink/12 py-4"
                      >
                        <div>
                          <p className="text-[0.9375rem] text-ink">{e.label}</p>
                          {e.createdAt && (
                            <p className="mt-1 font-mono text-label uppercase tracking-wider text-stone">
                              {formatDate(e.createdAt)}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                          <Badge tone={e.status === "EARNED" ? "brand" : "ink"}>{e.status}</Badge>
                          <span className="font-display text-[1.15rem] tabular-nums text-brand">
                            +{e.points}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </Container>
        </Section>
      )}

      {/* ── Signed out, or signed in but not a member ── */}
      {(!user || (user && !rewards?.isMember)) && (
        <Section space="tight" className="!py-5 sm:!py-7 lg:!py-9">
          <Container>
            <div className={`${CARD} p-5 sm:p-7 lg:p-9`}>
              <div className="grid gap-7 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
                <div className="min-w-0">
                  <h2 className="[overflow-wrap:anywhere] font-display text-[clamp(1.8rem,1.2rem+2vw,2.7rem)] font-semibold leading-[1.08] text-ink">
                    What membership is, exactly
                  </h2>
                  <span aria-hidden="true" className="mt-4 block h-[3px] w-12 rounded-full bg-brand" />
                  <p className="mt-5 text-[1.0625rem] leading-relaxed text-stone">
                    It is a record of your relationship with the pieces you own. Points are held against
                    your account, they can be spent on early access, and they are not for sale.
                  </p>
                  {user && !rewards?.isMember && (
                    <p className="mt-4 text-[1.0625rem] leading-relaxed text-stone">
                      You are signed in but not yet a member. Joining takes one click and commits you to
                      nothing.
                    </p>
                  )}
                  <div className="mt-6">
                    {!user ? (
                      <PillCta href="/register">Join Now</PillCta>
                    ) : (
                      <form action={joinCircleAction}>
                        <JoinPill>Join Now</JoinPill>
                      </form>
                    )}
                  </div>
                </div>

                <ul className="grid min-w-0 grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                  {MEMBERSHIP_FACTS.map(({ Icon, title, text }) => (
                    <li key={title} className="flex min-w-0 items-start gap-4">
                      <span aria-hidden="true" className="grid h-[52px] w-[52px] flex-none place-items-center rounded-full bg-brand-tint/60 text-brand">
                        <Icon size={26} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block [overflow-wrap:anywhere] text-[1.0625rem] font-semibold leading-tight text-ink">{title}</b>
                        <span className="mt-1 block [overflow-wrap:anywhere] text-[0.9375rem] leading-snug text-stone">{text}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Container>
        </Section>
      )}

      {/* ── Tiers ── */}
      <Section space="tight" className="!py-5 sm:!py-7 lg:!py-9">
        <Container>
          <div className="max-w-2xl">
            <FlankedEyebrow>Tiers</FlankedEyebrow>
            <h2 className="mt-4 [overflow-wrap:anywhere] font-display text-[clamp(1.8rem,1.2rem+2vw,2.7rem)] font-semibold leading-[1.08] text-ink">
              Four tiers, and what each one adds
            </h2>
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-stone">
              The threshold is the only difference. Nothing here is sold.
            </p>
          </div>

          <ol className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {TIERS.map((t) => {
              const isCurrent = Boolean(user && rewards?.isMember && tier.name === t.name);
              const pct =
                isCurrent && nextTier
                  ? Math.min(100, Math.max(0, ((points - tierMin) / (tier.next! - tierMin)) * 100))
                  : 0;
              return (
                <li
                  key={t.name}
                  aria-current={isCurrent ? "true" : undefined}
                  className={`${CARD} flex min-w-0 flex-col p-4 sm:p-5 ${isCurrent ? "!ring-2 !ring-brand" : ""}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <TierEmblem name={t.name} rings={t.rings} size={52} />
                    {isCurrent && <Chip tone="brand">Yours</Chip>}
                  </div>
                  <h3 className="mt-3 [overflow-wrap:anywhere] font-display text-[1.25rem] font-semibold leading-tight text-ink sm:text-[1.4rem]">
                    {t.name}
                  </h3>
                  <p className="mt-1 font-mono text-label tabular-nums tracking-wider text-brand">
                    {t.min.toLocaleString()}+ pts
                  </p>
                  <p className="mt-3 [overflow-wrap:anywhere] text-[0.875rem] leading-snug text-stone sm:text-[0.9375rem]">{t.perk}</p>
                  {isCurrent && nextTier && (
                    <div className="mt-auto pt-5">
                      <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-2 text-[0.8125rem] leading-snug text-stone">
                        {pointsToNext} {pointsToNext === 1 ? "point" : "points"} to {nextTier.name}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </Container>
      </Section>

      {/* ── Earning ── */}
      <Section space="tight" className="!py-5 sm:!py-7 lg:!py-9">
        <Container>
          <div className="max-w-2xl">
            <FlankedEyebrow>Earning</FlankedEyebrow>
            <h2 className="mt-4 [overflow-wrap:anywhere] font-display text-[clamp(1.8rem,1.2rem+2vw,2.7rem)] font-semibold leading-[1.08] text-ink">
              Three ways to earn
            </h2>
            <p className="mt-4 text-[1.0625rem] leading-relaxed text-stone">
              These are the point values we pay out, as published rather than as aspiration.
            </p>
          </div>
          <ul className="mt-6 grid gap-3 sm:gap-4 md:grid-cols-3">
            {WAYS_TO_EARN.map((w, i) => {
              const Icon = EARN_ICONS[i % EARN_ICONS.length];
              return (
                <li key={w.name} className={`${CARD} flex min-w-0 items-start gap-4 p-4 sm:p-5 md:flex-col md:gap-4`}>
                  <span aria-hidden="true" className="grid h-[56px] w-[56px] flex-none place-items-center rounded-full bg-brand-tint/60 text-brand">
                    <Icon size={28} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="[overflow-wrap:anywhere] font-display text-[1.25rem] font-semibold leading-tight text-ink">{w.name}</h3>
                      <span className="max-w-full [overflow-wrap:anywhere] font-display text-[1.5rem] font-semibold tabular-nums leading-none text-brand">
                        +{w.points}
                        <span className="ml-1 font-mono text-label uppercase tracking-wider text-stone">pts</span>
                      </span>
                    </div>
                    <p className="mt-3 [overflow-wrap:anywhere] text-[0.9375rem] leading-relaxed text-stone">{w.how}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <p className="mt-6 max-w-prose border-l-2 border-brand/50 pl-4 text-meta leading-relaxed text-stone">
            Points are a record of your standing in the Circle, not a currency: they are not
            redeemable for money, and nothing on this page implies otherwise.
          </p>
        </Container>
      </Section>
    </>
  );
}
