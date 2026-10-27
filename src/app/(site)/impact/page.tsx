import type { Metadata } from "next";
import { getImpactSummary, getInitiativesWithCommunity, getArtisanEarnings } from "@/lib/queries/impact";
import { Chip } from "@/components/ui/SectionHeader";
import { Container, Section } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Photo } from "@/components/media/Photo";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { CtaLink } from "@/components/ui/Button";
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

  const pct = (n: number) => (summary.grandTotal > 0 ? (n / summary.grandTotal) * 100 : 0);

  return (
    <>
      <PageHeader
        eyebrow="The impact"
        title="From a community to a customer, and back to the community."
        lede="Every purchase creates a ripple of change: supporting artisans, strengthening communities and preserving culture. Every figure on this page is computed live from the orders placed on this platform. Nothing is written by hand or estimated."
        photo={<Photo name="hero-sunset-woman" ratio="panorama" priority sizes="(min-width: 1024px) 68vw, 100vw" className="!h-full !aspect-auto" imgClassName="object-cover object-right" />}
      >
        <dl className="paper-card mt-12 grid max-w-3xl grid-cols-2 gap-x-8 gap-y-6 p-6 sm:grid-cols-4">
          {[
            { v: summary.communitiesSupported, l: "Communities supported" },
            { v: summary.artisansSupported, l: "Artisans paid" },
            { v: formatUSD(summary.grandTotal), l: "Total distributed" },
            { v: summary.braceletsSold, l: "Pieces sold" }
          ].map((s) => (
            <div key={s.l}>
              <dd className="font-display text-[clamp(1.6rem,1.2rem+1.4vw,2.4rem)] leading-none tabular-nums text-ink">{s.v}</dd>
              <dt className="mt-2 font-mono text-label uppercase tracking-wider text-stone">{s.l}</dt>
            </div>
          ))}
        </dl>
      </PageHeader>

      {/* ── Recent impact activity: the community initiatives, newest first ── */}
      {initiatives.length > 0 && (
        <Section space="tight">
          <Container>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="font-display text-title-sm text-ink">Recent impact activity</h2>
              <a href="#initiatives" className="hit-link text-[0.85rem] font-semibold text-brand hover:text-brand-deep">View full ledger →</a>
            </div>
            <div className="mt-6 overflow-x-auto">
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
                        <td className="whitespace-nowrap py-4 pr-4 text-[0.9rem] text-ink">
                          <span aria-hidden="true" className="mr-3 inline-block h-2.5 w-2.5 rounded-full bg-brand align-middle" />
                          {formatDate(i.targetDate)}
                        </td>
                        <td className="py-4 pr-4 text-[0.9rem] text-ink">{i.communityName}</td>
                        <td className="py-4 pr-4 text-[0.9rem] text-ink/80">{i.title}</td>
                        <td className="py-4 text-[0.9rem] font-medium tabular-nums text-ink">{formatUSD(i.amountUSD)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Container>
        </Section>
      )}

      {/* ── The split ── */}
      <Section>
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
          <div className="mt-14 grid gap-12 lg:grid-cols-2 lg:gap-16">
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

          <ul className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-3">
            {BUCKETS.map((b) => (
              <li key={b.key} className="border-t border-ink/15 pt-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-[1.25rem] text-ink">{b.label}</h3>
                  <span className="font-mono text-label tabular-nums tracking-wider text-stone">
                    {Math.round(LEDGER_SPLIT[b.key] * 100)}%
                  </span>
                </div>
                <p className="mt-2.5 font-display text-[1.6rem] tabular-nums text-ink">
                  {formatUSD(summary.totals[b.key])}
                </p>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-stone">{b.note}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* ── Community initiatives ── */}
      <Section tone="ink" id="initiatives">
        <Container>
          <SectionHeader
            tone="dark"
            eyebrow="The community share"
            title="What the ring-fenced 10% funds"
            lede="Initiatives nominated by the community itself, with the partner and target date recorded against each one."
          />

          {initiatives.length === 0 ? (
            <div className="mt-12">
              <EmptyState title="No initiatives recorded yet" body="The community share is held until the first initiative is agreed." />
            </div>
          ) : (
            <ul className="mt-14 border-t border-bone/20">
              {initiatives.map((i) => (
                <li
                  key={i.id}
                  className="grid gap-4 border-b border-bone/20 py-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-10"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-display text-[1.25rem] text-bone">{i.title}</h3>
                      <Chip tone="inv">{i.status}</Chip>
                    </div>
                    <p className="mt-3 max-w-prose text-[0.9375rem] leading-relaxed text-bone/65">
                      {i.description}
                    </p>
                    <p className="mt-4 font-mono text-label uppercase tracking-wider text-bone/60">
                      {i.communityName} &middot; Partner {i.partner} &middot; Target{" "}
                      {formatDate(i.targetDate)}
                    </p>
                  </div>
                  <p className="font-display text-[1.6rem] tabular-nums text-brand-tint sm:text-right">
                    {formatUSD(i.amountUSD)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </Section>

      {/* ── Earnings ── */}
      <Section>
        <Container>
          <SectionHeader
            eyebrow="By maker"
            title="What each artisan has earned"
            lede="The artisan share of every piece sold, aggregated per maker."
          />

          {earnings.length === 0 ? (
            <div className="mt-12">
              <EmptyState title="No earnings recorded yet" />
            </div>
          ) : (
            <div className="mt-14 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">Earnings by artisan</caption>
                <thead>
                  <tr className="border-b border-ink/25">
                    <th scope="col" className="py-3 pr-6 font-mono text-label font-normal uppercase tracking-wider text-stone">
                      Artisan
                    </th>
                    <th scope="col" className="py-3 pr-6 font-mono text-label font-normal uppercase tracking-wider text-stone">
                      Community
                    </th>
                    <th scope="col" className="py-3 text-right font-mono text-label font-normal uppercase tracking-wider text-stone">
                      Earned
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {earnings.map((e) => (
                    <tr key={e.artisanId} className="border-b border-ink/12">
                      <th scope="row" className="py-4 pr-6 text-[0.9375rem] font-normal text-ink">
                        {e.name}
                      </th>
                      <td className="py-4 pr-6 text-[0.9375rem] text-stone">{e.communityName}</td>
                      <td className="py-4 text-right font-display text-[1.15rem] tabular-nums text-ink">
                        {formatUSD(e.earnedUSD)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-14 border-t border-ink/15 pt-8">
            <p className="max-w-prose text-[0.9375rem] leading-relaxed text-stone">
              Want the split for one specific piece? Every bracelet&rsquo;s own passport carries its
              individual ledger &mdash; artisan, platform and community, for that piece alone.
            </p>
            <div className="mt-7 flex flex-wrap gap-x-8 gap-y-4">
              <CtaLink href="/passports">Browse issued passports</CtaLink>
              <CtaLink href="/shop">Shop the collection</CtaLink>
            </div>
            <p className="mt-7 text-meta text-stone">
              Every figure above is computed from the orders placed on this platform and divided
              under the published split. Refunds, if issued, are settled separately.
            </p>
          </div>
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
      <div className="flex h-3 w-full overflow-hidden bg-ink/8">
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
