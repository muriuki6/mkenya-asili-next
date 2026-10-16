import type { Metadata } from "next";
import { getImpactSummary, getInitiativesWithCommunity, getArtisanEarnings } from "@/lib/queries/impact";
import { Chip } from "@/components/ui/SectionHeader";
import { Container, Section } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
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
        eyebrow="The live ledger"
        title="Where every shilling lands."
        lede="Every figure on this page is computed live from the orders placed on this platform. Nothing here is written by hand, and nothing here is an estimate of what we hope to do."
        tone="dark"
        meta={
          <>
            {summary.braceletsSold} sold &middot; {summary.artisansSupported} makers &middot;{" "}
            {summary.communitiesSupported} communities
          </>
        }
      />

      {/* ── Headline totals ── */}
      <div className="border-b border-ink/15 bg-bone-dim">
        <Container className="py-12">
          <dl className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { v: formatUSD(summary.grandTotal), l: "Total distributed", hint: "Across every completed order" },
              { v: summary.artisansSupported, l: "Artisans paid", hint: "Distinct makers with a sold piece" },
              { v: summary.communitiesSupported, l: "Communities reached", hint: "With at least one sale" },
              { v: summary.braceletsSold, l: "Pieces sold", hint: "Sold or activated" }
            ].map((s) => (
              <div key={s.l}>
                <dd className="font-display text-[clamp(1.9rem,1.4rem+1.6vw,2.6rem)] leading-none tabular-nums text-ink">
                  {s.v}
                </dd>
                <dt className="mt-3 font-mono text-label uppercase tracking-wider text-brand">{s.l}</dt>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-stone">{s.hint}</p>
              </div>
            ))}
          </dl>
        </Container>
      </div>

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
      <Section tone="ink">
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
