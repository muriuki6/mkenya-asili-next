import { notFound } from "next/navigation";
import { getPassportView, getJourneyLocations, getJourneyPieceCount, getAllCommunitiesLite } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { publicJourneyLabel } from "@/lib/passport-status";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/money";
import { Screen, Heading, Caption } from "@/components/story/Bits";
import { IconMap, IconGlobe, IconPin, IconUsers, IconHammer } from "@/components/story/icons";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Map");
}

export default async function MapPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const user = await getCurrentUser();
  const isOwner = Boolean(user && view.bracelet.ownerId === user.id);
  const [places, pieces, communities] = await Promise.all([getJourneyLocations(), getJourneyPieceCount(), getAllCommunitiesLite()]);
  const countries = new Set(places.map((p) => p.country)).size;
  const total = places.reduce((n, p) => n + p.pieces, 0);
  const top = places.slice(0, 5);
  const { journey, bracelet } = view;

  // The maker's step is public. Later steps carry the buyer's city, so only the owner sees it.
  const steps = journey
    .filter((j) => !/^made in /i.test(j.label))
    .map((j) => {
      const label = isOwner ? j.label : publicJourneyLabel(j.label);
      const m = label.match(/^(.*?)\s+in\s+(.+)$/i);
      return { id: j.id, step: m ? `${m[1]} in` : label, value: m ? m[2] : formatDate(j.occurredAt) };
    });

  return (
    <Screen bg="bg-orange-50">
      <div className="mx-auto max-w-[672px] px-3 pb-6 pt-5">
        <header className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-orange-100 text-orange-600"><IconMap className="h-6 w-6" /></span>
          <h1 className="mt-3 font-sans text-[24px] font-semibold leading-tight text-gray-900">Global Community</h1>
          <p className="mt-1 text-[12px] text-gray-600">From Kenya to the World</p>
        </header>

        <ul className="mt-5 grid grid-cols-3 gap-3">
          {[
            { v: places.length, l: "Cities", Icon: IconGlobe, c: "text-blue-600" },
            { v: pieces, l: "Bracelets", Icon: IconPin, c: "text-red-500" },
            { v: countries, l: "Countries", Icon: IconUsers, c: "text-green-600" }
          ].map(({ v, l, Icon, c }) => (
            <li key={l} className="rounded-xl border border-gray-100 bg-white px-2 py-3.5 text-center shadow-sm">
              <Icon className={`mx-auto h-4 w-4 ${c}`} />
              <p className="mt-2 text-[20px] leading-none text-gray-900">{v}</p>
              <p className="mt-1.5 text-[10px] text-gray-500">{l}</p>
            </li>
          ))}
        </ul>

        <section className="relative mt-4 overflow-hidden rounded-2xl bg-gray-300 shadow-sm" aria-label="Globe">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/story/global-community.jpg" alt="A globe, turned to show the northern hemisphere" className="aspect-[16/9] w-full object-cover" loading="lazy" />
          <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-4 pb-3 pt-10 text-[12px] text-white">
            {places.length > 0
              ? `Bracelets have been recorded in ${places.length} ${places.length === 1 ? "city" : "cities"} so far`
              : "Journeys appear here as bracelets are activated"}
          </p>
        </section>

        {top.length > 0 && (
          <section className="mt-6" aria-labelledby="top">
            <h2 id="top" className="font-sans text-[15px] font-semibold text-gray-900">Top Locations</h2>
            <ol className="mt-3 space-y-2.5">
              {top.map((p, i) => (
                <li key={`${p.city}-${p.country}`} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-gradient-to-br from-orange-500 to-red-600 text-[11px] font-semibold text-white">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-gray-900">{p.city} <span className="ml-0.5 text-[11px] font-normal text-gray-500">&bull; {p.country}</span></p>
                    <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-gray-500"><IconPin className="h-3 w-3 text-orange-500" />{p.pieces} {p.pieces === 1 ? "bracelet" : "bracelets"}</p>
                  </div>
                  {total > 0 && <span className="flex-none rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-sp-red">{Math.round((p.pieces / total) * 100)}%</span>}
                </li>
              ))}
            </ol>
          </section>
        )}

        {places.length > 5 && (
          <section className="mt-6" aria-labelledby="all">
            <h2 id="all" className="font-sans text-[15px] font-semibold text-gray-900">All Locations</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
              {places.map((p) => (
                <li key={`${p.city}-${p.country}`} className="flex items-start gap-2">
                  <IconPin className="mt-0.5 h-3.5 w-3.5 flex-none text-orange-500" />
                  <span className="min-w-0 flex-1 text-[11.5px] font-medium text-gray-900">{p.city}<span className="block text-[9.5px] font-normal text-gray-400">{p.country}</span></span>
                  <span className="text-[11px] font-semibold text-orange-600">{p.pieces}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── This bracelet's journey ── */}
        <section className="mt-6" aria-labelledby="jr">
          <Caption>Your bracelet&rsquo;s journey</Caption>
          <Heading id="jr" className="mt-1 !text-[17px]">From Kenya to the World</Heading>
          <div className="mt-3 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 p-4">
            <ol>
              <li className="flex items-center gap-3">
                <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-orange-500 text-white"><IconHammer className="h-4 w-4" /></span>
                <span>
                  <span className="block text-[8.5px] font-medium uppercase tracking-[0.14em] text-gray-400">Made in</span>
                  <span className="block text-[12.5px] font-semibold text-gray-900">{bracelet.community.county}, Kenya</span>
                </span>
              </li>
              {steps.map((s, i) => (
                <li key={s.id} className="flex items-center gap-3 pt-3">
                  <span className={`grid h-8 w-8 flex-none place-items-center rounded-full text-white ${i % 2 === 0 ? "bg-red-600" : "bg-blue-600"}`}><IconPin className="h-4 w-4" /></span>
                  <span>
                    <span className="block text-[8.5px] font-medium uppercase tracking-[0.14em] text-gray-400">{s.step}</span>
                    <span className="block text-[12.5px] font-semibold text-gray-900">{s.value}</span>
                  </span>
                </li>
              ))}
            </ol>
            {steps.length === 0 && <p className="mt-3 text-[11px] text-gray-500">More steps appear here as this piece travels.</p>}
            <p className="mt-4 border-t border-amber-100 pt-3 text-[9.5px] leading-relaxed text-gray-400">
              {isOwner
                ? "You are signed in as the owner, so you can see the places on your bracelet's own journey. Other visitors see the steps without the places."
                : "Only city-level totals are shown on this page. Nobody's name or address appears here."}
            </p>
          </div>
        </section>

        {/* ── Communities ── */}
        <section className="mt-6" aria-labelledby="cm">
          <Caption>Where it begins</Caption>
          <Heading id="cm" className="mt-1 !text-[17px]">Kenyan Artisan Communities</Heading>
          <p className="mt-0.5 text-[10px] text-gray-500">Communities + Artisans + Craft + Stories</p>
          <ul className="mt-3 space-y-2.5">
            {[...communities].sort((a, b) => Number(b.status === "ACTIVE") - Number(a.status === "ACTIVE") || a.name.localeCompare(b.name)).map((c) => {
              const active = c.status === "ACTIVE";
              return (
                <li key={c.slug} className={`flex items-start gap-3 rounded-xl border p-3 ${active ? "border-amber-200 bg-amber-50" : "border-gray-100 bg-white"}`}>
                  <span aria-hidden="true" className={`mt-1.5 h-1.5 w-1.5 flex-none rounded-full ${active ? "bg-green-500" : "bg-gray-300"}`} />
                  <div className="min-w-0">
                    <p className={`flex items-center gap-2 text-[12px] font-semibold ${active ? "text-gray-900" : "text-gray-500"}`}>
                      {c.name}
                      <span className={`rounded-full px-2 py-px text-[8.5px] font-semibold ${active ? "bg-green-700 text-white" : "border border-gray-200 text-gray-400"}`}>{active ? "Active" : "Future"}</span>
                    </p>
                    <p className={`text-[10px] ${active ? "text-gray-500" : "text-gray-400"}`}>{c.county}</p>
                    <p className={`mt-0.5 text-[10px] ${active ? "text-gray-600" : "text-gray-400"}`}>{c.summary}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 px-1 text-[9.5px] text-gray-400">Mkenya Asili works with communities who choose to participate. No community is presented or exploited without consent.</p>
        </section>

        <section className="mt-6 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-purple-50 p-4">
          <h2 className="font-display text-[15px] text-sp-red">A Global Movement</h2>
          <p className="mt-3 text-[11.5px] leading-relaxed text-gray-700">
            Every location on this map represents someone who chose to connect with Kenyan artisans and their stories. Together, we are building a global community that values cultural heritage, traditional craftsmanship, and genuine exchange.
          </p>
          <p className="mt-5 flex items-center gap-1.5 text-[11px] text-blue-700"><IconGlobe className="h-3.5 w-3.5" /> Rooted in Kenya. Carried by the World.</p>
        </section>
      </div>
    </Screen>
  );
}
