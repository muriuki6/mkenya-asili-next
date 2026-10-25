import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getBraceletByCode,
  getBraceletOwner,
  getStoryUnlocks,
  getJourney,
  getBraceletImpact
} from "@/lib/queries/bracelet";
import { getCurrentUser } from "@/lib/auth";
import { Badge } from "@/components/ui/Badge";
import { DataRow } from "@/components/ui/Stat";
import { Container, Section } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { CtaLink } from "@/components/ui/Button";
import { formatUSD, formatDate } from "@/lib/money";
import ActivateButton from "@/components/bracelet/ActivateButton";

export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const bracelet = await getBraceletByCode(params.code);
  return { title: bracelet ? `${bracelet.design.name} — Digital Passport` : "Passport" };
}

const STORIES = [
  { key: "welcome", label: "Welcome story" },
  { key: "artisan", label: "Artisan story" },
  { key: "culture", label: "Cultural meaning" },
  { key: "impact", label: "Community impact" },
  { key: "video", label: "Artisan video" }
];

export default async function BraceletPassportPage({ params }: { params: { code: string } }) {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) notFound();

  const user = await getCurrentUser();
  const isOwner = Boolean(user && bracelet.ownerId === user.id);

  if (bracelet.status === "IN_STOCK") {
    return (
      <Container>
        <div className="max-w-2xl py-6">
          <p className="eyebrow">Not yet issued</p>
          <h2 className="mt-5 text-title text-ink">This passport has not been written yet.</h2>
          <p className="lede mt-5">
            A passport is issued when the piece is bought and activated. Until then this page will
            show the maker, the culture behind the design, the journey and the impact of the sale.
          </p>
          <div className="mt-9">
            <CtaLink href={`/shop/${bracelet.code}`}>
              View it in the shop &middot; {formatUSD(bracelet.priceUSD)}
            </CtaLink>
          </div>
        </div>
      </Container>
    );
  }

  if (bracelet.status === "SOLD") {
    if (isOwner) {
      return (
        <Container>
          <div className="max-w-2xl py-6">
            <p className="eyebrow">Yours</p>
            <h2 className="mt-5 text-title text-ink">Ready to activate</h2>
            <p className="lede mt-5">
              This is your bracelet. Activate it to unlock the full passport, its story, and 100 Asili
              Circle points for the first tap.
            </p>
            <div className="mt-9">
              <ActivateButton braceletId={bracelet.id} />
            </div>
          </div>
        </Container>
      );
    }

    const owner = await getBraceletOwner(bracelet.ownerId);
    return (
      <Container>
        <div className="max-w-2xl py-6">
          <p className="eyebrow">Awaiting first tap</p>
          <h2 className="mt-5 text-title text-ink">The story is not unlocked yet</h2>
          <p className="lede mt-5">
            {owner
              ? "This bracelet has a new owner and is waiting for its first tap."
              : "This bracelet has been claimed and is waiting for its first tap."}{" "}
            Its full record appears here once it is activated.
          </p>
        </div>
      </Container>
    );
  }

  // ACTIVATED — the full passport.
  const [unlocked, journey, impactRows] = await Promise.all([
    getStoryUnlocks(bracelet.id),
    getJourney(bracelet.id),
    getBraceletImpact(bracelet.id)
  ]);

  const impactByBucket = { ARTISAN: 0, PLATFORM: 0, COMMUNITY: 0 };
  for (const row of impactRows) impactByBucket[row.bucket] += row.amountUSD;

  return (
    <>
      {/* ── The record ── */}
      <Container>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
          <div>
            <section aria-label="Passport record">
              <h2 className="font-mono text-label uppercase tracking-wider text-stone">
                Passport record
              </h2>
              <dl className="mt-5 border-t border-ink/15">
                <DataRow k="Bracelet ID" v={bracelet.code} />
                <DataRow k="Collection" v={bracelet.collection || "The Collection"} mono={false} />
                <DataRow k="Edition" v={`${bracelet.editionNumber} of ${bracelet.editionSize}`} />
                <DataRow k="Origin" v={`${bracelet.community.county}, Kenya`} mono={false} />
                <DataRow k="Artisan" v={bracelet.artisan.name} mono={false} />
                <DataRow k="Community" v={bracelet.community.name} mono={false} />
                <DataRow k="Registered" v={formatDate(bracelet.createdAt)} />
                <DataRow
                  k="Activated"
                  v={bracelet.activatedAt ? formatDate(bracelet.activatedAt) : "—"}
                />
              </dl>
            </section>

            <section aria-label="Unlocked stories" className="mt-12">
              <h2 className="font-mono text-label uppercase tracking-wider text-stone">
                Unlocked stories
              </h2>
              <ul className="mt-5 border-t border-ink/15">
                {STORIES.map((s) => {
                  const isUnlocked = unlocked.has(s.key);
                  return (
                    <li key={s.key} className="flex items-center justify-between gap-4 border-b border-ink/12 py-3.5">
                      <span className={isUnlocked ? "text-ink" : "text-stone"}>{s.label}</span>
                      <Badge tone={isUnlocked ? "brand" : "quiet"}>
                        {isUnlocked ? "Unlocked" : "Locked"}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
              <CtaLink href={`/bracelet/${bracelet.code}/certificate`}>View the certificate</CtaLink>
              <CtaLink href="/circle">Circle rewards</CtaLink>
            </div>
          </div>

          {/* ── The record, read ── */}
          <div className="space-y-12">
            <section>
              <h2 className="text-title-sm text-ink">The maker</h2>
              <p className="mt-3 font-display text-[1.15rem] text-ink">{bracelet.artisan.name}</p>
              <p className="mt-4 max-w-prose text-[1.05rem] leading-relaxed text-stone">
                {bracelet.artisan.bio}
              </p>
              <blockquote className="mt-6 border-l-2 border-brand-deep pl-5">
                <p className="font-display text-[1.2rem] leading-snug text-ink">
                  &ldquo;{bracelet.artisan.quote}&rdquo;
                </p>
              </blockquote>
            </section>

            <section>
              <h2 className="text-title-sm text-ink">What the pattern means</h2>
              <p className="mt-4 max-w-prose text-[1.05rem] leading-relaxed text-stone">
                {bracelet.design.story}
              </p>
            </section>

            <section>
              <h2 className="text-title-sm text-ink">Its journey</h2>
              {journey.length === 0 ? (
                <p className="mt-4 text-[0.9375rem] text-stone">No journey recorded yet.</p>
              ) : (
                <ol className="mt-5 border-t border-ink/15">
                  {journey.map((j) => (
                    <li
                      key={j.id}
                      className="flex gap-4 border-b border-ink/12 py-3.5"
                    >
                      <span aria-hidden="true" className="mt-[0.5rem] h-1.5 w-1.5 flex-none rounded-full bg-brand" />
                      <div className="flex-1">
                        <p className="text-[0.9375rem] text-ink">{j.label}</p>
                      </div>
                      <span className="flex-none font-mono text-label tabular-nums tracking-wider text-stone">
                        {formatDate(j.occurredAt)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              <p className="mt-4 text-meta text-stone">
                Aggregated locations only — individual addresses are never shown.
              </p>
            </section>

            <section>
              <h2 className="text-title-sm text-ink">Where this purchase went</h2>
              <ul className="mt-5 border-t border-ink/15">
                <ImpactRow label="Artisan" amount={impactByBucket.ARTISAN} note="Fair remuneration for the maker" />
                <ImpactRow
                  label="Platform"
                  amount={impactByBucket.PLATFORM}
                  note="Technology, logistics, storytelling and quality control"
                />
                <ImpactRow
                  label="Community"
                  amount={impactByBucket.COMMUNITY}
                  note="Ring-fenced toward agreed community initiatives"
                />
              </ul>
              <div className="mt-7">
                <Link
                  href="/impact"
                  className="inline-flex items-center gap-2.5 font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
                >
                  See where the community share goes
                  <svg width="16" height="9" viewBox="0 0 18 10" fill="none" aria-hidden="true">
                    <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.3" />
                  </svg>
                </Link>
              </div>
            </section>
          </div>
        </div>
      </Container>
    </>
  );
}

function ImpactRow({ label, amount, note }: { label: string; amount: number; note: string }) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink/12 py-4">
      <div>
        <span className="font-mono text-label uppercase tracking-wider text-brand">{label}</span>
        <p className="mt-1 text-meta text-stone">{note}</p>
      </div>
      <span className="font-display text-[1.5rem] tabular-nums text-ink">{formatUSD(amount)}</span>
    </li>
  );
}
