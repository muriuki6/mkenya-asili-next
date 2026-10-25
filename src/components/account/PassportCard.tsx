import Link from "next/link";
import { BeadRing, AvatarFace } from "@/components/account/BeadRing";
import { LinkButton } from "@/components/ui/Button";
import { generatePassportNumber } from "@/lib/queries/profile";
import { tierFor } from "@/lib/queries/account";
import { tierProgress, mrzLines } from "@/lib/profile-meta";
import { avatarSrc } from "@/lib/avatar";
import { formatDate } from "@/lib/money";
import type { users } from "@/db/schema";

type ProfileRow = typeof users.$inferSelect;

/**
 * The top of the account page: a person's Asili passport.
 *
 * Everything here is real. The ring is built from the bracelets they own, the
 * tier and the bar come from their earned points through the same `tierFor`
 * the Circle page uses, and the number is derived from their id.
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
  const [mrz1, mrz2] = mrzLines(profile.name, passportNo);
  const showPublic = profile.showPublicPassport && profile.handle;

  return (
    <section aria-labelledby="passport-name" className="profile-banner text-bone">
      <div className="grid gap-8 p-6 sm:p-9 md:grid-cols-[auto_1fr] md:gap-12">
        <div className="flex justify-center md:justify-start">
          <BeadRing
            beads={braceletBeads}
            size={188}
            className="text-bone"
            label={ownedCount === 0 ? "Passport ring, no bracelets yet" : `Passport ring made from ${ownedCount} ${ownedCount === 1 ? "bracelet" : "bracelets"}`}
          >
            <AvatarFace src={avatarSrc(profile)} name={name} />
          </BeadRing>
        </div>

        <div className="min-w-0">
          <p className="font-mono text-label uppercase tracking-wider text-brand-tint">Asili passport</p>
          <h1 id="passport-name" className="mt-2 font-display text-display-sm break-words text-bone">
            {name}
          </h1>
          <p className="mt-1.5 text-[0.9375rem] text-bone/70">
            {[profile.handle ? `@${profile.handle}` : null, profile.location].filter(Boolean).join(" · ") ||
              "Add a handle and a place to complete your passport."}
          </p>
          {profile.bio && <p className="mt-4 max-w-measure text-[0.9375rem] leading-relaxed text-bone/85">{profile.bio}</p>}

          <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
            <div>
              <dt className="font-mono text-label uppercase tracking-wider text-bone/55">Passport no.</dt>
              <dd className="mt-1 font-mono text-[0.8125rem]">{passportNo}</dd>
            </div>
            <div>
              <dt className="font-mono text-label uppercase tracking-wider text-bone/55">Issued</dt>
              <dd className="mt-1 text-[0.875rem]">{formatDate(profile.createdAt)}</dd>
            </div>
            <div>
              <dt className="font-mono text-label uppercase tracking-wider text-bone/55">Pieces</dt>
              <dd className="mt-1 text-[0.875rem]">{ownedCount}</dd>
            </div>
          </dl>

          <div className="mt-6 max-w-md">
            <div className="flex items-baseline justify-between gap-4">
              <p className="font-display text-title-xs">{tier.name}</p>
              <p className="font-mono text-label uppercase tracking-wider text-bone/65">
                {tier.next === null ? "Top tier" : `${remaining} pts to ${nextName(tier.next)}`}
              </p>
            </div>
            <div
              className="mt-2 h-1.5 w-full bg-bone/15"
              role="progressbar"
              aria-label={`Progress through ${tier.name} tier`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(fraction * 100)}
            >
              <div className="h-full bg-brand" style={{ width: `${Math.max(fraction * 100, 2)}%` }} />
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <LinkButton href="/account/settings" variant="onDark" size="sm">
              Edit profile
            </LinkButton>
            {showPublic ? (
              <LinkButton href={`/u/${profile.handle}`} variant="onDarkOutline" size="sm">
                View public passport
              </LinkButton>
            ) : (
              <Link
                href="/account/settings#privacy"
                className="inline-flex min-h-[38px] items-center text-[0.8125rem] text-bone/70 underline underline-offset-[6px] decoration-bone/30 hover:text-bone"
              >
                Make your passport public
              </Link>
            )}
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="select-none overflow-hidden whitespace-nowrap border-t border-bone/15 px-6 py-3 font-mono text-[0.6875rem] leading-5 tracking-[0.22em] text-bone/30 sm:px-9">
        <div>{mrz1}</div>
        <div>{mrz2}</div>
      </div>
    </section>
  );
}

function nextName(next: number) {
  return next === 500 ? "Silver" : next === 1000 ? "Gold" : "Heritage";
}
