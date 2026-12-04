import Link from "next/link";
import { PassportRing } from "@/components/account/PassportRing";
import { AIcon, ACARD, PILL_SOLID, PILL_OUTLINE, type AIconName } from "@/components/account/AccountBits";
import { generatePassportNumber } from "@/lib/queries/profile";
import { tierFor } from "@/lib/queries/account";
import { tierProgress } from "@/lib/profile-meta";
import { avatarSrc } from "@/lib/avatar";
import { formatDate } from "@/lib/money";
import type { users } from "@/db/schema";

type ProfileRow = typeof users.$inferSelect;

/**
 * The top of the account page: a person's Asili passport.
 *
 * Everything about the person is real. The ring's colours come from the bracelets
 * they own, the tier and the bar come from their earned points through the
 * same `tierFor` the Circle page uses, and the number is derived from their id.
 * On a wide screen a photograph of beadwork closes the card on the right; it is
 * the same picture for everyone and says nothing about them.
 */
export function PassportCard({
  profile,
  braceletBeads,
  ownedCount,
  points
}: {
  profile: ProfileRow;
  braceletBeads: string[];
  ownedCount: number;
  points: number;
}) {
  const name = profile.displayName || profile.name;
  const passportNo = generatePassportNumber(profile.id);
  const tier = tierFor(points);
  const { fraction, remaining } = tierProgress(points, tier.next);
  const showPublic = profile.showPublicPassport && profile.handle;
  const src = avatarSrc(profile);

  const facts: { icon: AIconName; label: string; value: string; mono?: boolean }[] = [
    { icon: "passport", label: "Passport No.", value: passportNo, mono: true },
    { icon: "calendar", label: "Issued", value: formatDate(profile.createdAt) },
    { icon: "box", label: "Pieces", value: String(ownedCount) }
  ];

  return (
    <section aria-labelledby="passport-name" className={`${ACARD} relative overflow-hidden`}>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,19rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
        <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-[auto_1px_minmax(0,1fr)] md:items-center md:gap-7">
          <div className="flex justify-center md:justify-start">
            <div className="relative">
              <PassportRing
                colors={braceletBeads}
                size={176}
                label={ownedCount === 0 ? "Passport ring, no bracelets yet" : `Passport ring in the colours of ${ownedCount} ${ownedCount === 1 ? "bracelet" : "bracelets"}`}
              >
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="grid h-full w-full place-items-center font-display text-[3.75rem] leading-none text-white" aria-hidden="true">
                    {name.trim().charAt(0).toUpperCase() || "·"}
                  </span>
                )}
              </PassportRing>
              <Link
                href="/account/settings#profile"
                aria-label="Edit your profile photo"
                className="absolute bottom-1 right-1 grid h-9 w-9 place-items-center rounded-full bg-white text-ink ring-1 ring-ink/10 shadow-[0_8px_18px_-8px_rgb(var(--hair-rgb)/0.6)] transition-colors hover:text-brand"
              >
                <AIcon name="pencil" size={17} />
              </Link>
            </div>
          </div>

          <span aria-hidden="true" className="hidden h-full w-px bg-brand/20 md:block" />

          <div className="min-w-0">
            <p className="font-mono text-label uppercase tracking-wider text-brand-deep">Asili passport</p>
            <h2 id="passport-name" className="mt-1 break-words font-display text-[clamp(1.6rem,1.2rem+1.6vw,2.3rem)] font-semibold leading-tight text-ink">
              {name}
            </h2>
            <p className="mt-1 text-[0.9375rem] text-stone [overflow-wrap:anywhere]">
              {[profile.handle ? `@${profile.handle}` : null, profile.location].filter(Boolean).join(" · ") ||
                "Add a handle and a place to complete your passport."}
            </p>
            {profile.bio && <p className="mt-3 max-w-measure text-[0.9375rem] leading-relaxed text-ink/80 [overflow-wrap:anywhere]">{profile.bio}</p>}

            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 min-[480px]:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label} className="flex min-w-0 items-start gap-2.5">
                  <AIcon name={f.icon} size={22} className="mt-0.5 text-brand" />
                  <div className="min-w-0">
                    <dt className="text-[0.8125rem] leading-tight text-stone">{f.label}</dt>
                    <dd className={`mt-0.5 text-[0.9375rem] font-medium leading-tight text-ink [overflow-wrap:anywhere] ${f.mono ? "font-mono text-[0.8125rem]" : ""}`}>{f.value}</dd>
                  </div>
                </div>
              ))}
            </dl>

            <div className="mt-4 max-w-md">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                <p className="flex items-center gap-2 font-display text-[1.125rem] font-semibold text-brand-deep">
                  <AIcon name="crown" size={20} className="text-brand" />
                  {tier.name}
                </p>
                <p className="font-mono text-label uppercase tracking-wider text-stone">
                  {tier.next === null ? "Top tier" : `${remaining} pts to ${nextName(tier.next)}`}
                </p>
              </div>
              <div
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ink/10"
                role="progressbar"
                aria-label={`Progress through ${tier.name} tier`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(fraction * 100)}
              >
                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(fraction * 100, 2)}%` }} />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/account/settings" className={PILL_SOLID}>
                <AIcon name="pencil" size={17} />
                Edit profile
              </Link>
              {showPublic ? (
                <Link href={`/u/${profile.handle}`} className={PILL_OUTLINE}>
                  <AIcon name="user" size={17} />
                  View public passport
                </Link>
              ) : (
                <Link href="/account/settings#privacy" className={PILL_OUTLINE}>
                  <AIcon name="user" size={17} />
                  Make your passport public
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Wide screens only: the same photograph of beadwork for everyone, tinted
            in the brand red and cut by a soft curve where it meets the card. */}
        <div aria-hidden="true" className="relative hidden overflow-hidden bg-brand-deep lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/img/feat-beadwork-set.webp"
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover object-[18%_92%]"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-brand-deep/80 via-brand-deep/55 to-brand/45" />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 0H36C33 34 20 72 0 100H0Z" fill="#fff" />
            <path d="M36 0C33 34 20 72 0 100" fill="none" stroke="rgb(185 39 54)" strokeOpacity="0.18" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          </svg>
          <p className="absolute right-6 top-6 text-right font-display text-[1.375rem] italic leading-tight text-white">
            Our culture. Our identity.
            <span className="ml-auto mt-2 block h-px w-14 bg-white/70" />
          </p>
        </div>
      </div>
    </section>
  );
}

function nextName(next: number) {
  return next === 500 ? "Silver" : next === 1000 ? "Gold" : "Heritage";
}
