import { notFound } from "next/navigation";
import { getPassportView, getCommunityInitiatives } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { LEDGER_SPLIT, formatUSD, formatDate } from "@/lib/money";
import { PageTitle, Card, Prose } from "@/components/story/Bits";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Impact");
}

const STATUS = { PLANNING: "Planning", ACTIVE: "Active", COMPLETE: "Complete" } as const;

export default async function ImpactPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet, impact } = view;
  const initiatives = await getCommunityInitiatives(bracelet.community.id);
  const showAmounts = bracelet.status === "ACTIVATED" && view.hasLedger;
  const buckets = [
    { key: "ARTISAN", name: "Artisan", note: "Fair remuneration for the maker." },
    { key: "PLATFORM", name: "Platform", note: "Technology, logistics, storytelling and quality control." },
    { key: "COMMUNITY", name: "Community", note: "Ring-fenced toward agreed community initiatives." }
  ] as const;

  return (
    <div className="space-y-5">
      <PageTitle
        eyebrow="How a purchase contributes"
        title="Your impact"
        lede={bracelet.status === "IN_STOCK" ? "How the sale of this piece will be divided." : "How the sale of this piece was divided."}
      />
      {view.content?.impactStory && <Card title="Your impact story"><Prose>{view.content.impactStory}</Prose></Card>}
      <ul className="space-y-3">
        {buckets.map((b) => (
          <li key={b.key} className="pp-card border-l-4 border-brand p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[1.25rem] text-ink">{b.name}</h2>
              <span className="font-mono text-[0.8125rem] text-brand-deep">{Math.round(LEDGER_SPLIT[b.key] * 100)}%</span>
            </div>
            <p className="mt-1 text-[0.875rem] text-ink/65">{b.note}</p>
            {showAmounts && (
              <p className="mt-3 font-display text-[1.5rem] tabular-nums text-ink">{formatUSD(impact[b.key])}</p>
            )}
          </li>
        ))}
      </ul>
      {!showAmounts && (
        <p className="px-1 text-[0.8125rem] text-ink/60">Amounts appear here once the piece has been sold and activated.</p>
      )}
      <section aria-labelledby="ini">
        <h2 id="ini" className="font-display text-[1.3rem] text-brand-deep">Community initiatives &middot; {bracelet.community.name}</h2>
        {initiatives.length === 0 ? (
          <div className="mt-3"><Card><Prose>No initiatives have been recorded for this community yet.</Prose></Card></div>
        ) : (
          <ul className="mt-3 space-y-3">
            {initiatives.map((i) => (
              <li key={i.id} className="pp-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[0.9375rem] font-semibold text-ink">{i.title}</p>
                  <span className="flex-none rounded-full bg-brand/10 px-2.5 py-1 text-[0.6875rem] font-semibold text-brand-deep">{STATUS[i.status]}</span>
                </div>
                <p className="mt-1 text-[0.8125rem] text-ink/65">{i.description}</p>
                <p className="mt-2 text-[0.75rem] text-ink/55">Partner: {i.partner} &middot; Target {formatDate(i.targetDate)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
