import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getRewardsSummary, tierFor } from "@/lib/queries/account";
import { joinCircleAction } from "@/lib/auth-actions";
import { Chip } from "@/components/ui/SectionHeader";
import { Badge } from "@/components/ui/Badge";
import { Container, Section } from "@/components/ui/Container";
import { Photo } from "@/components/media/Photo";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Button, LinkButton, CtaLink } from "@/components/ui/Button";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = {
  title: "Asili Circle",
  description:
    "Belong to the people who carry Kenyan culture. Points for the first tap, for sharing a passport, and for bringing someone new."
};

const TIERS = [
  { name: "Bronze", min: 0, perk: "Basic rewards and welcome discount" },
  { name: "Silver", min: 500, perk: "Early access and exclusive designs" },
  { name: "Gold", min: 1000, perk: "VIP benefits and cultural experiences" },
  { name: "Heritage", min: 2000, perk: "Artisan visits and special events" }
];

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
      <PageHeader
        eyebrow="The Circle"
        title="The people who carry Kenyan culture."
        lede="Membership is voluntary and costs nothing. Points are earned by activating a bracelet, by sharing a passport, and by bringing someone new — and they are recorded against your account, not a mailing list."
        tone="dark"
        backdrop={<Photo name="hero-sunset-woman" ratio="panorama" priority sizes="100vw" className="!h-full !aspect-auto" imgClassName="object-cover object-right" />}
        actions={
          !user ? (
            <>
              <LinkButton href="/login?next=/circle" variant="onDark" size="lg">
                Sign in to join
              </LinkButton>
              <LinkButton href="/register" variant="onDarkOutline" size="lg">
                Create an account
              </LinkButton>
            </>
          ) : !rewards?.isMember ? (
            <form action={joinCircleAction}>
              <Button type="submit" variant="onDark" size="lg">
                Join Asili Circle
              </Button>
            </form>
          ) : null
        }
        meta={
          user && rewards?.isMember ? (
            <>
              {tier.name} tier &middot; member since{" "}
              {rewards.joinedAt ? formatDate(rewards.joinedAt) : "—"}
            </>
          ) : (
            <>Four tiers &middot; no fee &middot; leave any time</>
          )
        }
      />

      {/* ── Signed-in member ── */}
      {user && rewards?.isMember && (
        <Section space="tight">
          <Container>
            <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
              <section aria-label="Your standing">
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

              <section aria-label="Recent points">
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
                        <div className="flex items-baseline gap-4">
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
        <Section space="tight">
          <Container>
            <div className="max-w-prose">
              <h2 className="text-title-sm text-ink">What membership is, exactly</h2>
              <p className="mt-5 text-[1.05rem] leading-relaxed text-stone">
                It is a record of your relationship with the pieces you own. Points are held against
                your account, they can be spent on early access, and they are not for sale.
              </p>
              {user && !rewards?.isMember && (
                <p className="mt-5 text-[1.05rem] leading-relaxed text-stone">
                  You are signed in but not yet a member. Joining takes one click and commits you to
                  nothing.
                </p>
              )}
            </div>
          </Container>
        </Section>
      )}

      {/* ── Tiers ── */}
      <Section tone="bone" className="border-y border-ink/12 bg-bone-dim">
        <Container>
          <SectionHeader
            eyebrow="Tiers"
            title="Four tiers, and what each one adds"
            lede="The threshold is the only difference. Nothing here is sold."
          />

          <ol className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {TIERS.map((t) => {
              const isCurrent = user && rewards?.isMember && tier.name === t.name;
              return (
                <li
                  key={t.name}
                  className={
                    isCurrent
                      ? "border-t-2 border-brand pt-6"
                      : "border-t border-ink/15 pt-6"
                  }
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-display text-[1.25rem] text-ink">{t.name}</h3>
                    {isCurrent && <Chip tone="brand">Yours</Chip>}
                  </div>
                  <p className="mt-2 font-mono text-label tabular-nums tracking-wider text-brand">
                    {t.min.toLocaleString()}+ pts
                  </p>
                  <p className="mt-4 text-[0.9375rem] leading-relaxed text-stone">{t.perk}</p>
                </li>
              );
            })}
          </ol>
        </Container>
      </Section>

      {/* ── Earning ── */}
      <Section>
        <Container>
          <SectionHeader
            eyebrow="Earning"
            title="Three ways to earn"
            lede="These are the point values we pay out, as published rather than as aspiration."
          />
          <ul className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-3">
            {WAYS_TO_EARN.map((w) => (
              <li key={w.name} className="border-t border-ink/15 pt-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-[1.2rem] text-ink">{w.name}</h3>
                  <span className="font-display text-[1.2rem] tabular-nums text-brand">
                    +{w.points}
                  </span>
                </div>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-stone">{w.how}</p>
              </li>
            ))}
          </ul>

          <p className="mt-14 max-w-prose border-t border-ink/15 pt-8 text-meta leading-relaxed text-stone">
            Points are a record of your standing in the Circle, not a currency: they are not
            redeemable for money, and nothing on this page implies otherwise.
          </p>
        </Container>
      </Section>
    </>
  );
}
