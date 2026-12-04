import type { Metadata } from "next";
import { getImpactSummary, getInitiativesWithCommunity, getArtisanEarnings } from "@/lib/queries/impact";
import { Container, Section } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { PillCta } from "@/components/home/PillCta";
import { ImpactStats } from "@/components/impact/ImpactStats";
import { InitiativeCards } from "@/components/impact/InitiativeCards";
import { ArtisanEarnings, PassportNote } from "@/components/impact/ArtisanEarnings";
import { formatUSD, formatDate, LEDGER_SPLIT } from "@/lib/money";

export const metadata: Metadata = {
  title: "Impact",
  description:
    "The live ledger: how each sale is split, who has been paid, and which community initiatives the ring-fenced share funds."
};

const BUCKETS = [
  {
    key: "ARTISAN" as const,
    label: "Artisan",
    colour: "bg-brand-deep",
    text: "text-brand-deep",
    note: "Fair remuneration for the maker, going directly to the artisan who created each piece."
  },
  {
    key: "PLATFORM" as const,
    label: "Platform",
    colour: "bg-stone",
    text: "text-stone",
    note: "Technology, NFC registration, materials, logistics, storytelling and quality control."
  },
  {
    key: "COMMUNITY" as const,
    label: "Community",
    colour: "bg-brand",
    text: "text-brand",
    note: "A ring-fenced contribution toward initiatives the community itself agrees on."
  }
];

export default async function ImpactPage() {
  const [summary, initiatives, earnings] = await Promise.all([
    getImpactSummary(),
    getInitiativesWithCommunity(),
    getArtisanEarnings()
  ]);

  const communityPct = Math.round(LEDGER_SPLIT.COMMUNITY * 100);
  const pct = (n: number) => (summary.grandTotal > 0 ? (n / summary.grandTotal) * 100 : 0);

  return (
    <>
      <header>
        <Container className="pb-4 pt-8 sm:pb-6 lg:pt-12">
          <div className="grid items-center gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-10">
            <div className="min-w-0">
              <p className="eyebrow flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-brand/40" />
                The impact
              </p>
              <h1 className="mt-4 text-[clamp(2rem,1.1rem+3.2vw,3.5rem)] font-display font-semibold leading-[1.04] tracking-[-0.02em] text-ink [overflow-wrap:anywhere]">
                From a community to a customer, and back to the <span className="text-brand [overflow-wrap:anywhere]">community.</span>
              </h1>
              <p className="lede mt-4 max-w-[34rem] text-stone">
                Every purchase creates a ripple of change: supporting artisans, strengthening communities and preserving culture. Every figure on this page is computed live from the orders placed on this platform. Nothing is written by hand or estimated.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <PillCta href="/shop">Shop the Collection</PillCta>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/img/ref/impact-hero.webp"
              alt="Three artisans beading together"
              width={896}
              height={293}
              fetchPriority="high"
              className="aspect-[896/293] w-full rounded-[1.25rem] object-cover ring-1 ring-brand/10"
            />
          </div>
          <ImpactStats
            communities={summary.communitiesSupported}
            artisans={summary.artisansSupported}
            totalLabel={formatUSD(summary.grandTotal)}
            pieces={summary.braceletsSold}
          />
        </Container>
      </header>

      {/* ── Earnings: what each maker has been paid ── */}
      <Section space="tight" className="!py-6 sm:!py-8 lg:!py-10">
        <Container>
          <SectionHeader
            eyebrow="By maker"
            title={
              <>
                What each artisan has <span className="text-brand">earned</span>
              </>
            }
            lede="The artisan share of every piece sold, aggregated per maker."
          />

          {earnings.length === 0 ? (
            <div className="mt-6">
              <EmptyState title="No earnings recorded yet" />
            </div>
          ) : (
            <ArtisanEarnings rows={earnings} />
          )}
          <PassportNote />
        </Container>
      </Section>

      {/* ── Recent impact activity: the community initiatives, newest first ── */}
      {initiatives.length > 0 && (
        <Section space="tight" className="!py-6 sm:!py-8 lg:!py-10">
          <Container>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display text-title-sm text-ink">Recent impact activity</h2>
              <a href="#initiatives" className="hit-link text-[0.85rem] font-semibold text-brand hover:text-brand-deep">View full ledger →</a>
            </div>
            <div className="mt-6 overflow-x-auto rounded-[1.75rem] bg-white px-5 pb-2 pt-5 ring-1 ring-brand/10 shadow-[0_30px_60px_-40px_rgb(var(--hair-rgb)/0.45)] sm:px-8">
              <table className="w-full min-w-[40rem] text-left">
                <thead>
                  <tr className="border-b border-ink/12">
                    {["Date", "Community", "Activity", "Amount"].map((h) => (
                      <th key={h} scope="col" className="pb-3 pr-4 font-mono text-label font-normal uppercase tracking-wider text-stone">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...initiatives]
                    .sort((a, b) => +new Date(b.targetDate) - +new Date(a.targetDate))
                    .slice(0, 6)
                    .map((i) => (
                      <tr key={i.id} className="border-b border-ink/10">
                        <td className="whitespace-nowrap py-3 pr-4 text-[0.9rem] text-ink">
                          <span aria-hidden="true" className="mr-3 inline-block h-2.5 w-2.5 rounded-full bg-brand align-middle" />
                          {formatDate(i.targetDate)}
                        </td>
                        <td className="py-3 pr-4 text-[0.9rem] text-ink">{i.communityName}</td>
                        <td className="py-3 pr-4 text-[0.9rem] text-ink/80">{i.title}</td>
                        <td className="py-3 text-[0.9rem] font-medium tabular-nums text-ink">{formatUSD(i.amountUSD)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Container>
        </Section>
      )}

      {/* ── The split ── */}
      <Section className="!py-6 sm:!py-8 lg:!py-10">
        <Container>
          <SectionHeader
            eyebrow="The split"
            title="Every sale is divided three ways"
            lede={
              <>
                The proportions are set in{" "}
                <code className="font-mono text-[0.8125rem] text-brand">src/lib/money.ts</code> and
                applied at checkout, so the ledger below is the arithmetic of those constants rather
                than a description of them.
              </>
            }
          />

          {/* Configured split, and what has actually been distributed. Two bars,
              because conflating the two is how an impact page starts lying. */}
          <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:gap-12">
            <div>
              <h3 className="font-mono text-label uppercase tracking-wider text-stone">
                The configured split
              </h3>
              <SplitBar
                segments={BUCKETS.map((b) => ({
                  label: b.label,
                  pct: LEDGER_SPLIT[b.key] * 100,
                  colour: b.colour
                }))}
                className="mt-5"
              />
            </div>

            <div>
              <h3 className="font-mono text-label uppercase tracking-wider text-stone">
                What has actually been distributed
              </h3>
              {summary.grandTotal > 0 ? (
                <SplitBar
                  segments={BUCKETS.map((b) => ({ label: b.label, pct: pct(summary.totals[b.key]), colour: b.colour }))}
                  className="mt-5"
                />
              ) : (
                <p className="mt-5 text-[0.9375rem] text-stone">
                  Nothing has been distributed yet, so there is no distribution to show.
                </p>
              )}
            </div>
          </div>

          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {BUCKETS.map((b) => (
              <li key={b.key} className="min-w-0 rounded-[1.5rem] bg-white p-5 ring-1 ring-brand/10 shadow-[0_16px_34px_-24px_rgb(var(--hair-rgb)/0.5)]">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="min-w-0 [overflow-wrap:anywhere] font-display text-[1.25rem] font-semibold text-ink">{b.label}</h3>
                  <span className="font-mono text-label tabular-nums tracking-wider text-stone">
                    {Math.round(LEDGER_SPLIT[b.key] * 100)}%
                  </span>
                </div>
                <p className="mt-2.5 [overflow-wrap:anywhere] font-display text-[1.6rem] lining-nums tabular-nums text-ink">
                  {formatUSD(summary.totals[b.key])}
                </p>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-stone">{b.note}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* ── Community initiatives ── */}
      <Section id="initiatives" className="!py-6 sm:!py-8 lg:!py-10">
        <Container>
          {initiatives.length === 0 ? (
            <>
              <SectionHeader
                align="center"
                eyebrow="The community share"
                title={`What the ring-fenced ${communityPct}% funds`}
                lede="Initiatives nominated by the community itself, with the partner and target date recorded against each one."
              />
              <div className="mt-6">
                <EmptyState title="No initiatives recorded yet" body="The community share is held until the first initiative is agreed." />
              </div>
            </>
          ) : (
            <InitiativeCards
              eyebrow="The community share"
              title={`What the ring-fenced ${communityPct}% funds`}
              lede="Initiatives nominated by the community itself, with the partner and target date recorded against each one."
              initiatives={initiatives}
            />
          )}
        </Container>
      </Section>
    </>
  );
}

/**
 * A three-part proportional bar. Each segment is labelled in text below the
 * bar, so the proportions are never communicated by colour alone.
 */
function SplitBar({
  segments,
  className
}: {
  segments: { label: string; pct: number; colour: string }[];
  className?: string;
}) {
  const total = segments.reduce((n, s) => n + s.pct, 0);

  return (
    <div className={className}>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-ink/8">
        {segments.map((s) => (
          <div
            key={s.label}
            className={s.colour}
            style={{ width: `${total > 0 ? (s.pct / total) * 100 : 0}%` }}
          />
        ))}
      </div>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
        {segments.map((s) => (
          <div key={s.label} className="flex items-baseline gap-2">
            <span aria-hidden="true" className={`h-2 w-2 flex-none translate-y-px ${s.colour}`} />
            <dt className="font-mono text-label uppercase tracking-wider text-stone">{s.label}</dt>
            <dd className="font-mono text-[0.8125rem] tabular-nums text-ink">
              {s.pct.toFixed(s.pct % 1 === 0 ? 0 : 1)}%
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
