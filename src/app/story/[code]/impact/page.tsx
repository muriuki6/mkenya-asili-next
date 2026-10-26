import { notFound } from "next/navigation";
import { getPassportView, getAllInitiatives, getJourneyLocations } from "@/lib/queries/passport-view";
import { getImpactSummary } from "@/lib/queries/impact";
import { passportMetadata } from "@/lib/passport-meta";
import { LEDGER_SPLIT, formatUSD } from "@/lib/money";
import { communityPhoto } from "@/lib/story-content";
import { initiativeFocus, allocationShares, type Focus } from "@/lib/impact-focus";
import { Screen, Heading, Body, Caption } from "@/components/story/Bits";
import {
  IconHeart, IconUsers, IconGlobe, IconTrend, IconCheckCircle, IconClock, IconPin, IconCap, IconBox,
  IconNfc, IconVideo, IconHammer
} from "@/components/story/icons";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Impact");
}

const STATUS = { PLANNING: "Planning", ACTIVE: "Active", COMPLETE: "Complete" } as const;
const FOCUS_ICON: Record<Focus, { Icon: typeof IconCap; tile: string }> = {
  education: { Icon: IconCap, tile: "bg-blue-100 text-blue-600" },
  health: { Icon: IconHeart, tile: "bg-rose-100 text-rose-600" },
  skills: { Icon: IconUsers, tile: "bg-purple-100 text-purple-600" },
  materials: { Icon: IconBox, tile: "bg-green-100 text-green-600" },
  general: { Icon: IconHeart, tile: "bg-red-100 text-red-600" }
};
const monthYear = (d: Date) => new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(d);

export default async function ImpactPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet, impact } = view;
  const community = bracelet.community;
  const [allInitiatives, summary, places] = await Promise.all([
    getAllInitiatives(),
    getImpactSummary(),
    getJourneyLocations()
  ]);
  // This bracelet's own community first, then the rest, soonest first within each.
  const initiatives = [
    ...allInitiatives.filter((i) => i.communityId === community.id),
    ...allInitiatives.filter((i) => i.communityId !== community.id)
  ];
  const shares = allocationShares(allInitiatives.map((i) => i.amountUSD));
  const pct = (k: keyof typeof LEDGER_SPLIT) => Math.round(LEDGER_SPLIT[k] * 100);
  const countries = new Set(places.map((p) => p.country)).size;
  const showAmounts = bracelet.status === "ACTIVATED" && view.hasLedger;
  const photo = communityPhoto(community.slug);

  const tiles = [
    { value: summary.artisansSupported, label: "Artisans Supported", Icon: IconUsers, grad: "from-orange-500 to-red-600" },
    { value: summary.communitiesSupported, label: "Partner Communities", Icon: IconGlobe, grad: "from-blue-500 to-purple-600" },
    { value: summary.braceletsCreated.toLocaleString("en-US"), label: "Bracelets Created", Icon: IconTrend, grad: "from-green-500 to-teal-600" },
    { value: countries, label: "Countries Reached", Icon: IconGlobe, grad: "from-pink-500 to-rose-600" }
  ];

  const areas = [
    { key: "ARTISAN", name: "Artisan", note: "Fair remuneration for the maker", text: "The largest portion of every sale goes directly to the artisan who created the piece, providing a sustainable, dignified income for their family and community.", bar: "bg-amber-600", bg: "bg-amber-50 border-amber-100" },
    { key: "PLATFORM", name: "Platform", note: "Storytelling, technology & operations", text: "Covers NFC registration, the digital platform, quality control, photography, story capture, logistics, and ongoing community support infrastructure.", bar: "bg-blue-600", bg: "bg-blue-50 border-blue-100" },
    { key: "COMMUNITY", name: "Community", note: "Agreed community initiatives", text: "A direct contribution toward community-nominated initiatives: education, healthcare access, materials sourcing, or cultural preservation projects. Communities decide together.", bar: "bg-green-700", bg: "bg-green-50 border-green-100" }
  ] as const;

  return (
    <Screen bg="bg-red-50">
      <div className="mx-auto max-w-[672px] px-3 pb-6 pt-5">
        <header className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-100 text-red-600"><IconHeart className="h-6 w-6" /></span>
          <h1 className="mt-3 font-sans text-[24px] font-semibold leading-tight text-gray-900">Community Impact</h1>
          <p className="mt-1 text-[12px] text-gray-600">See how your purchase makes a difference</p>
        </header>

        <ul className="mt-5 grid grid-cols-2 gap-3">
          {tiles.map(({ value, label, Icon, grad }) => (
            <li key={label} className={`flex min-h-[132px] flex-col items-center justify-center rounded-xl bg-gradient-to-br ${grad} p-4 text-center text-white shadow-md`}>
              <Icon className="h-5 w-5" />
              <p className="mt-3 text-[28px] font-light leading-none">{value}</p>
              <p className="mt-2 text-[10.5px] text-white/90">{label}</p>
            </li>
          ))}
        </ul>

        {/* How we're making a difference: the recorded initiatives, sized by what is allocated to each */}
        {allInitiatives.length > 0 && (
          <section className="mt-6" aria-labelledby="diff">
            <Heading id="diff" className="!font-sans !text-[14px] !font-semibold !text-gray-900">How We&rsquo;re Making a Difference</Heading>
            <ul className="mt-3 space-y-2.5">
              {allInitiatives.map((i, n) => {
                const { Icon, tile } = FOCUS_ICON[initiativeFocus(i.title, i.description)];
                return (
                  <li key={i.id} className="sp-card-shadow rounded-xl border border-gray-100 bg-white p-3.5">
                    <div className="flex items-start gap-3">
                      <span className={`grid h-9 w-9 flex-none place-items-center rounded-lg ${tile}`}><Icon className="h-[18px] w-[18px]" /></span>
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold leading-snug text-gray-900">{i.title}</p>
                        <p className="mt-0.5 text-[10.5px] leading-snug text-gray-500">{i.description}</p>
                      </div>
                    </div>
                    {shares[n] > 0 && (
                      <div className="mt-3">
                        <div className="flex items-baseline justify-between text-[10px] text-gray-500">
                          <span>Share of allocated funding &middot; {formatUSD(i.amountUSD)}</span>
                          <span className="font-semibold text-gray-700">{shares[n]}%</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-red-100" role="presentation">
                          <div className="h-full rounded-full bg-sp-red" style={{ width: `${shares[n]}%` }} />
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Your impact story: the administrator's words, or the standard introduction, then the real split */}
        <section className="sp-card-shadow mt-6 rounded-2xl border border-gray-100 bg-white p-4" aria-labelledby="story">
          <h2 id="story" className="font-sans text-[14px] font-semibold text-gray-900">Your Impact Story</h2>
          <Body className="mt-3">
            {view.content?.impactStory ||
              (bracelet.status === "IN_STOCK"
                ? "When you buy this bracelet, you become part of a larger story of economic empowerment and cultural preservation. Here's how a sale is divided:"
                : "When you purchased this bracelet, you became part of a larger story of economic empowerment and cultural preservation. Here's how your contribution ripples through the community:")}
          </Body>
          <ul className="mt-3 space-y-2.5">
            <li className="rounded-lg border-l-[3px] border-orange-500 bg-orange-50 p-3">
              <p className="text-[11px] font-semibold text-orange-900">Direct Income</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-orange-800">{pct("ARTISAN")}% of the sale price goes directly to the artisan who created your bracelet, providing sustainable income for their family.</p>
            </li>
            <li className="rounded-lg border-l-[3px] border-blue-500 bg-blue-50 p-3">
              <p className="text-[11px] font-semibold text-blue-900">Community Fund</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-blue-800">{pct("COMMUNITY")}% is set aside for the community, to support the initiatives the community agrees on, such as education, healthcare and materials sourcing.</p>
            </li>
            <li className="rounded-lg border-l-[3px] border-green-600 bg-green-50 p-3">
              <p className="text-[11px] font-semibold text-green-900">Platform &amp; Storytelling</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-green-800">{pct("PLATFORM")}% keeps the platform running: NFC registration, story capture, quality control and logistics.</p>
            </li>
          </ul>
        </section>

        {photo && (
          <section className="sp-card-shadow mt-4 overflow-hidden rounded-2xl bg-white" aria-label={`${community.name} community`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt={`People of the ${community.name} community`} className="aspect-[16/8] w-full object-cover" loading="lazy" />
            <p className="bg-gradient-to-r from-orange-500 to-red-600 px-4 py-3 text-[11.5px] font-medium text-white">
              Artisan communities working together to preserve tradition and build a sustainable future
            </p>
          </section>
        )}

        <section className="mt-6" aria-labelledby="areas">
          <Caption>How your purchase contributes</Caption>
          <Heading id="areas" className="mt-1 !text-[17px]">Three Areas of Impact</Heading>
          <ul className="mt-3 space-y-3">
            {areas.map((a) => (
              <li key={a.key} className={`relative overflow-hidden rounded-xl border p-4 pl-5 ${a.bg}`}>
                <span aria-hidden="true" className={`absolute inset-y-3 left-0 w-1 rounded-r ${a.bar}`} />
                <p className="flex items-center gap-2 text-[13.5px] font-semibold text-gray-900">
                  {a.name}
                  <span className="rounded-full bg-white/80 px-2 py-0.5 font-mono text-[9px] font-normal text-gray-500">{Math.round(LEDGER_SPLIT[a.key] * 100)}% of each sale</span>
                </p>
                <p className="mt-1 text-[9.5px] font-medium uppercase tracking-[0.1em] text-gray-500">{a.note}</p>
                <p className="mt-2 text-[11.5px] leading-relaxed text-gray-700">{a.text}</p>
                {showAmounts && <p className="mt-2 text-[12px] font-semibold text-gray-900">From your piece: {formatUSD(impact[a.key])}</p>}
              </li>
            ))}
          </ul>
          {!showAmounts && <p className="mt-2 px-1 text-[10.5px] text-gray-500">Amounts from this piece appear here once it has been sold and activated.</p>}
        </section>

        <section className="mt-6" aria-labelledby="ini">
          <Caption>Community initiatives</Caption>
          <Heading id="ini" className="mt-1 !text-[17px]">Where the Impact Goes</Heading>
          {initiatives.length === 0 ? (
            <p className="sp-card-shadow mt-3 rounded-xl border border-gray-100 bg-white p-4 text-[12px] text-gray-600">No initiatives have been recorded yet.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {initiatives.map((i) => {
                const active = i.status !== "PLANNING";
                const mine = i.communityId === community.id;
                return (
                  <li key={i.id} className="sp-card-shadow rounded-xl border border-gray-100 bg-white p-3.5">
                    <div className="flex items-start gap-2.5">
                      {active ? <IconCheckCircle className="mt-0.5 h-4 w-4 flex-none text-green-600" /> : <IconClock className="mt-0.5 h-4 w-4 flex-none text-orange-500" />}
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-semibold leading-snug text-gray-900">{i.title}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[10.5px] text-gray-500">
                          <IconPin className="h-3 w-3" />
                          {i.county}
                          <span>&middot; {monthYear(i.targetDate)}</span>
                          {mine && <span className="rounded-full bg-red-50 px-1.5 py-px text-[9px] font-semibold text-sp-red">Your bracelet&rsquo;s community</span>}
                        </p>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-gray-600">{i.description}</p>
                        <p className="mt-1 text-[10px] text-gray-400">Partner: {i.partner}</p>
                      </div>
                      <span className={`flex-none rounded-full px-2 py-0.5 text-[9px] font-semibold text-white ${active ? "bg-green-700" : "bg-orange-500"}`}>{STATUS[i.status]}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Community Station: how the platform share is put to work */}
        <section className="mt-6 overflow-hidden rounded-2xl bg-[#2b2726] p-4 text-white" aria-labelledby="station">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-amber-500/20 text-sp-gold"><IconBox className="h-[18px] w-[18px]" /></span>
            <div>
              <h2 id="station" className="font-display text-[16px] leading-tight text-white">Community Station</h2>
              <p className="text-[10.5px] text-gray-400">The bridge between craft and commerce</p>
            </div>
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-gray-300">
            Each Mkenya Asili Community Station supports artisans at the source &mdash; where the bracelets are actually made &mdash; with the tools and infrastructure to bring their work to the world.
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {[
              { Icon: IconNfc, label: "NFC Registration" },
              { Icon: IconVideo, label: "Story Capture" },
              { Icon: IconCheckCircle, label: "Quality Control" },
              { Icon: IconHammer, label: "Materials Support" }
            ].map(({ Icon, label }) => (
              <li key={label} className="flex items-center gap-2 rounded-lg bg-white/[0.06] px-3 py-2.5 text-[10.5px] text-gray-200">
                <Icon className="h-3.5 w-3.5 flex-none text-sp-gold" />
                {label}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6 rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-orange-50 p-6 text-center">
          <IconHeart className="mx-auto h-8 w-8 text-red-600" />
          <h2 className="mt-3 font-sans text-[15px] font-semibold text-gray-900">Thank You</h2>
          <p className="mt-3 text-[12px] leading-relaxed text-gray-700">
            By choosing Mkenya Asili, you are supporting traditional artisans, preserving cultural heritage, and creating real economic opportunities in Kenyan communities.
          </p>
          <p className="mt-5 text-[11px] text-gray-600">Share your impact using <strong className="text-sp-red">#MkenyaAsili</strong></p>
        </section>
      </div>
    </Screen>
  );
}
