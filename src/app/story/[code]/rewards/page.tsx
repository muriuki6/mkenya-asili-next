import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { getCurrentUser } from "@/lib/auth";
import { getRewardsSummary, tierFor } from "@/lib/queries/account";
import { joinCircleAction } from "@/lib/auth-actions";
import { TIERS, WAYS_TO_EARN } from "@/lib/circle";
import { Screen, SoftTile, Heading, Caption } from "@/components/story/Bits";
import { IconStar, IconPhone, IconShare, IconUsers, IconCheck, IconLock, IconGlobe, IconBook, IconBox, IconSpark } from "@/components/story/icons";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Rewards");
}

const EARN_ICONS = [IconPhone, IconShare, IconUsers];
const EARN_LABELS = ["First Tap", "Share Your Story"]; // the labels the platform writes when it awards them
const TIER_DOT = ["bg-orange-700", "bg-gray-400", "bg-amber-400", "bg-sp-red"];

export default async function RewardsPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const user = await getCurrentUser();
  const rewards = user ? await getRewardsSummary(user.id) : null;
  const points = rewards?.earnedPoints ?? 0;
  const tier = tierFor(points);
  const next = tier.next;
  const tierIdx = Math.max(0, TIERS.findIndex((t) => t.name === tier.name));
  const tierMin = TIERS[tierIdx].min;
  const nextName = next === null ? null : TIERS.find((t) => t.min === next)?.name ?? null;
  const pct = next === null ? 100 : Math.min(100, Math.max(0, Math.round(((points - tierMin) / (next - tierMin)) * 100)));
  const earnedLabels = new Set((rewards?.events ?? []).filter((e) => e.status === "EARNED").map((e) => e.label));
  const shareReward = WAYS_TO_EARN.find((w) => w.name === "Share your story")?.points ?? 50;
  const code = view.bracelet.code;

  return (
    <Screen bg="bg-neutral-50">
      <div className="mx-auto max-w-[672px] px-3 pb-6 pt-5">
        <header className="text-center">
          <h1 className="font-display text-[24px] leading-tight text-sp-red">Your Rewards</h1>
          <p className="mt-1.5 text-[11.5px] text-gray-500">Unlock exclusive benefits and experiences</p>
        </header>

        {/* ── Points ── */}
        <section className="sp-grad mt-5 rounded-2xl p-5 text-white shadow-lg shadow-black/10" aria-label="Your points">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[9.5px] font-medium uppercase tracking-[0.14em] text-white/60">Your points</p>
              {user ? (
                <>
                  <p className="mt-1.5 font-display text-[40px] leading-none">{points}</p>
                  <p className="mt-1.5 text-[11px] font-medium text-sp-gold">{tier.name} Tier{rewards && !rewards.isMember ? " · not yet a Circle member" : ""}</p>
                </>
              ) : (
                <>
                  <p className="mt-1.5 font-display text-[22px] leading-tight">Sign in to see your points</p>
                  <p className="mt-1.5 max-w-[16rem] text-[11px] leading-relaxed text-white/75">Points belong to your account, not to the bracelet.</p>
                </>
              )}
            </div>
            <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-white/15 text-sp-gold"><IconStar className="h-5 w-5" /></span>
          </div>
          {user ? (
            <div className="mt-6" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={nextName ? `Progress to ${nextName}` : "Top tier reached"}>
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/80">{nextName ? `Progress to ${nextName}` : "Top tier reached"}</span>
                {next !== null && <span className="font-medium text-sp-gold">{next - points} pts to go</span>}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} /></div>
            </div>
          ) : (
            <Link href={`/login?next=/story/${code}/rewards`} className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-white px-4 text-[12px] font-semibold text-sp-red">Sign in</Link>
          )}
        </section>

        {/* ── Earn ── */}
        <section className="mt-6" aria-labelledby="earn">
          <Heading id="earn" className="!text-[15px]">Earn Points</Heading>
          <ul className="mt-3 space-y-2.5">
            {WAYS_TO_EARN.map((w, i) => {
              const Icon = EARN_ICONS[i] ?? IconStar;
              const done = earnedLabels.has(EARN_LABELS[i] ?? "");
              return (
                <li key={w.name} className={`flex items-center gap-3 rounded-xl border p-3 ${done ? "border-green-200 bg-green-50" : "border-gray-100 bg-white"}`}>
                  <SoftTile tone={done ? "green" : "gray"} size={32}><Icon className="h-4 w-4" /></SoftTile>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[12px] font-semibold text-gray-900">
                      {w.name}
                      {done && <span className="rounded-full bg-green-600 px-1.5 py-px text-[8.5px] font-semibold text-white">Earned</span>}
                    </p>
                    <p className="text-[10.5px] text-gray-500">{w.how}</p>
                  </div>
                  <p className="flex-none text-[13px] font-semibold text-sp-red">+{w.points} <span className="text-[9.5px] font-normal text-gray-400">pts</span></p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ── Tiers ── */}
        <section className="mt-6 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-rose-50 p-4" aria-labelledby="tiers">
          <Heading id="tiers" className="!text-[15px]">Membership Tiers</Heading>
          <ul className="mt-4 space-y-2">
            {TIERS.map((t, i) => {
              const current = Boolean(user) && t.name === tier.name;
              const reached = Boolean(user) && points >= t.min;
              const top = TIERS[i + 1];
              return (
                <li key={t.name} className={`flex items-center gap-3 rounded-xl border bg-white p-3 ${current ? "border-amber-300" : "border-white"}`}>
                  <span aria-hidden="true" className={`h-2.5 w-2.5 flex-none rounded-full ${TIER_DOT[i] ?? "bg-gray-400"}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-semibold text-gray-900">{t.name} <span className="font-normal text-gray-400">({t.min.toLocaleString()}{top ? `–${(top.min - 1).toLocaleString()}` : "+"} pts)</span></p>
                    <p className="text-[10.5px] text-gray-500">{t.perk}</p>
                  </div>
                  {user && (reached ? <IconCheck className="h-4 w-4 flex-none text-green-600" /> : <IconLock className="h-3.5 w-3.5 flex-none text-gray-300" />)}
                </li>
              );
            })}
          </ul>
        </section>

        {/* ── Share nudge ── */}
        <section className="mt-5 rounded-2xl bg-sp-red p-5 text-center text-white">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-sp-gold">Earn {shareReward} points</p>
          <p className="mt-1.5 font-display text-[16px]">Share Your Bracelet Story</p>
          <Link href={`/story/${code}/share`} className="mt-4 inline-flex min-h-[38px] items-center rounded-lg bg-white px-5 text-[12px] font-semibold text-sp-red">Share now</Link>
        </section>

        {/* ── Asili Circle ── */}
        <section className="mt-7" aria-labelledby="circle">
          <Caption>Community</Caption>
          <h2 id="circle" className="mt-1 font-display text-[19px] text-sp-red">Asili Circle</h2>
          <p className="mt-1 text-[11px] text-gray-500">Join the cultural community. Participation is voluntary.</p>
          <div className="relative mt-3 overflow-hidden rounded-2xl bg-sp-dark p-4 text-white">
            <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-500/15" />
            <div className="relative">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-amber-500/20 text-amber-400"><IconGlobe className="h-[18px] w-[18px]" /></span>
                <div>
                  <p className="font-display text-[14px] leading-tight">Asili Circle</p>
                  <p className="text-[10px] text-white/60">A community of cultural carriers</p>
                </div>
              </div>
              <p className="mt-4 text-[11.5px] leading-relaxed text-white/85">
                Membership is free and voluntary, and you can leave any time. Points are earned by activating a bracelet, sharing your story, and bringing someone new, and they are recorded against your account.
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-2 text-[10.5px] text-white/85">
                {[
                  { t: "Free to join", Icon: IconBook },
                  { t: "Leave any time", Icon: IconBox },
                  { t: "Four tiers", Icon: IconStar },
                  { t: "Points on your account", Icon: IconSpark }
                ].map(({ t, Icon }) => (
                  <li key={t} className="flex items-center gap-2 rounded-lg bg-white/[0.07] px-3 py-2.5"><Icon className="h-3.5 w-3.5 text-amber-400" />{t}</li>
                ))}
              </ul>
              {rewards?.isMember ? (
                <Link href="/circle" className="mt-4 flex min-h-[42px] w-full items-center justify-center rounded-lg bg-white/10 text-[12px] font-semibold text-white">You&rsquo;re a member &middot; open the Circle</Link>
              ) : user ? (
                <form action={joinCircleAction}>
                  <button type="submit" className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-orange-600 text-[12px] font-semibold text-white"><IconUsers className="h-4 w-4" /> Join Asili Circle</button>
                </form>
              ) : (
                <Link href={`/login?next=/story/${code}/rewards`} className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-orange-600 text-[12px] font-semibold text-white"><IconUsers className="h-4 w-4" /> Sign in to join</Link>
              )}
            </div>
          </div>
        </section>
      </div>
    </Screen>
  );
}
