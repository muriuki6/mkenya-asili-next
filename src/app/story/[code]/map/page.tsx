import { notFound } from "next/navigation";
import { getPassportView, getJourneyLocations, getAllCommunitiesLite } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { formatDate } from "@/lib/money";
import { PageTitle, Card, Stat, Prose } from "@/components/story/Bits";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Map");
}

export default async function MapPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const [places, communities] = await Promise.all([getJourneyLocations(), getAllCommunitiesLite()]);
  const countries = new Set(places.map((p) => p.country)).size;
  const pieces = places.reduce((n, p) => Math.max(n, p.pieces), 0);
  const { journey, bracelet } = view;
  const W = 360, H = 180;
  const x = (lon: number) => ((lon + 180) / 360) * W;
  const y = (lat: number) => ((90 - lat) / 180) * H;

  return (
    <div className="space-y-5">
      <PageTitle eyebrow="Global community" title="Where pieces travel" lede="Aggregated locations only. Individual addresses are never stored or shown." />
      {places.length === 0 ? (
        <Card><Prose>No journeys have been recorded yet. Locations appear here as bracelets are activated.</Prose></Card>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Stat value={places.length} label="Cities" />
            <Stat value={countries} label="Countries" />
            <Stat value={pieces} label="Most in one city" />
          </div>
          <div className="pp-card overflow-hidden bg-ink p-3">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Map of ${places.length} cities where pieces have been recorded`} className="w-full">
              {[-60, -30, 0, 30, 60].map((l) => <line key={l} x1="0" x2={W} y1={y(l)} y2={y(l)} stroke="rgb(255 255 255 / .1)" />)}
              {[-120, -60, 0, 60, 120].map((l) => <line key={l} y1="0" y2={H} x1={x(l)} x2={x(l)} stroke="rgb(255 255 255 / .1)" />)}
              {places.map((p) => (
                <circle key={`${p.city}-${p.country}`} cx={x(p.lon)} cy={y(p.lat)} r={3 + Math.min(4, p.pieces)} fill="rgb(var(--brand-lift-rgb))" stroke="white" strokeWidth="1"><title>{`${p.city}, ${p.country}: ${p.pieces}`}</title></circle>
              ))}
            </svg>
            <p className="px-1 pt-1 text-[0.75rem] text-white/60">Dots are cities; larger dots mean more pieces. Simple graticule, not a political map.</p>
          </div>
          <section aria-labelledby="top">
            <h2 id="top" className="font-display text-[1.3rem] text-brand-deep">Locations</h2>
            <ol className="mt-3 space-y-2">
              {places.map((p, i) => (
                <li key={`${p.city}-${p.country}`} className="pp-card flex items-center gap-3 p-3">
                  <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand text-[0.875rem] font-semibold text-white">{i + 1}</span>
                  <p className="flex-1 text-[0.9375rem] text-ink"><span className="font-semibold">{p.city}</span> <span className="text-ink/55">· {p.country}</span></p>
                  <span className="font-mono text-[0.8125rem] text-brand-deep">{p.pieces}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
      <section aria-labelledby="jr">
        <h2 id="jr" className="font-display text-[1.3rem] text-brand-deep">Your bracelet&rsquo;s journey</h2>
        <div className="mt-3 pp-card p-4">
          <p className="text-[0.875rem] text-ink/65">Made in {bracelet.community.county}, Kenya</p>
          {journey.length === 0 ? (
            <p className="mt-2 text-[0.9375rem] text-ink/75">No journey recorded for this piece yet.</p>
          ) : (
            <ol className="mt-3 divide-y divide-ink/10">
              {journey.map((j) => (
                <li key={j.id} className="flex items-baseline justify-between gap-3 py-2.5">
                  <span className="text-[0.9375rem] text-ink">{j.label}</span>
                  <span className="flex-none font-mono text-[0.75rem] text-ink/55">{formatDate(j.occurredAt)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
      <section aria-labelledby="cm">
        <h2 id="cm" className="font-display text-[1.3rem] text-brand-deep">Kenyan artisan communities</h2>
        <ul className="mt-3 space-y-2">
          {communities.map((c) => (
            <li key={c.slug} className={`pp-card p-3 ${c.status === "ACTIVE" ? "" : "opacity-70"}`}>
              <p className="text-[0.9375rem] font-semibold text-ink">{c.name} <span className="ml-1 rounded-full bg-brand/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-brand-deep">{c.status === "ACTIVE" ? "Active" : "Future"}</span></p>
              <p className="text-[0.8125rem] text-ink/60">{c.county}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
