import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { getCurrentUser } from "@/lib/auth";
import { getRewardsSummary, tierFor } from "@/lib/queries/account";
import { TIERS, WAYS_TO_EARN } from "@/lib/circle";
import { PageTitle, Card, Prose } from "@/components/story/Bits";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Rewards");
}

export default async function RewardsPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const user = await getCurrentUser();
  const rewards = user ? await getRewardsSummary(user.id) : null;
  const points = rewards?.earnedPoints ?? 0;
  const tier = tierFor(points);
  const next = tier.next;
  const tierMin = TIERS.find((t) => t.name === tier.name)?.min ?? 0;
  const pct = next === null ? 100 : Math.min(100, Math.round(((points - tierMin) / (next - tierMin)) * 100));

  return (
    <div className="space-y-5">
      <PageTitle eyebrow="Asili Circle" title="Your rewards" lede="Participation is voluntary and free." />
      {user ? (
        <section className="pp-hero rounded-[1.5rem] p-5 text-white">
          <p className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-white/75">Your points</p>
          <p className="mt-1 font-display text-[2.6rem] leading-none">{points}</p>
          <p className="mt-1 text-[0.875rem] text-white/85">{tier.name} tier{rewards && !rewards.isMember ? " · not yet a Circle member" : ""}</p>
          <div className="mt-4" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next tier">
            <div className="h-2 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-white" style={{ width: `${pct}%` }} /></div>
            <p className="mt-2 text-[0.75rem] text-white/80">{next === null ? "Top tier reached" : `${next - points} points to the next tier`}</p>
          </div>
        </section>
      ) : (
        <Card>
          <Prose>Sign in to see your own points and tier. Points belong to your account, not to the bracelet.</Prose>
          <Link href={`/login?next=/story/${view.bracelet.code}/rewards`} className="mt-4 flex min-h-[48px] items-center justify-center rounded-full bg-brand text-[0.9375rem] font-semibold text-white">Sign in</Link>
        </Card>
      )}
      <Card title="Earn points">
        <ul className="divide-y divide-ink/10">
          {WAYS_TO_EARN.map((w) => (
            <li key={w.name} className="flex items-center justify-between gap-3 py-3">
              <div><p className="text-[0.9375rem] font-semibold text-ink">{w.name}</p><p className="text-[0.8125rem] text-ink/60">{w.how}</p></div>
              <span className="font-mono text-[0.875rem] text-brand-deep">+{w.points}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Membership tiers" tone="gold">
        <ul className="space-y-2">
          {TIERS.map((t, i) => (
            <li key={t.name} className={`rounded-xl border bg-white p-3 ${user && t.name === tier.name ? "border-brand" : "border-ink/10"}`}>
              <p className="text-[0.9375rem] font-semibold text-ink">{t.name} <span className="font-normal text-ink/55">({t.min}{TIERS[i + 1] ? `–${TIERS[i + 1].min - 1}` : "+"} pts)</span></p>
              <p className="text-[0.8125rem] text-ink/65">{t.perk}</p>
            </li>
          ))}
        </ul>
      </Card>
      <Link href="/circle" className="flex min-h-[52px] items-center justify-center rounded-full border border-ink/15 bg-white text-[0.9375rem] font-medium text-ink">Open the Asili Circle</Link>
    </div>
  );
}
