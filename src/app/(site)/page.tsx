import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getFeaturedBracelet, getFeaturedStory, getPriceRange } from "@/lib/queries/home";
import { getShopListing } from "@/lib/queries/shop";
import { getAllCommunities } from "@/lib/queries/community";
import { getFeaturedStories } from "@/lib/queries/featured";
import { getImpactSummary } from "@/lib/queries/impact";
import { formatUSD, formatDate } from "@/lib/money";
import { Container, Section } from "@/components/ui/Container";
import { SectionHeader, Arrow, Rule } from "@/components/ui/SectionHeader";
import { CtaLink } from "@/components/ui/Button";
import { Photo } from "@/components/media/Photo";
import { photo, COMMUNITY_PHOTOS } from "@/lib/media";
import { ProductCard } from "@/components/shop/ProductCard";
import { Stat } from "@/components/ui/Stat";
import HeroTap from "@/components/home/HeroTap";
import StoryScroll from "@/components/home/StoryScroll";
import WhyAccordion from "@/components/home/WhyAccordion";
import JourneyTimeline from "@/components/home/JourneyTimeline";
import CommunityMap from "@/components/home/CommunityMap";
import SplitCalculator from "@/components/home/SplitCalculator";
import GoldenRule from "@/components/home/GoldenRule";

export const metadata: Metadata = {
  title: "Mkenya Asili — Kenyan Craft, Provenance & Community Impact",
  description:
    "One-off Kenyan bracelets, each with a digital passport: the community it came from, the maker it documents, and the ledger showing where the money lands."
};

const QUESTIONS = [
  { q: "Who made it?", a: "A named artisan, documented as the creator, with a biography, craft history and a pull-quote in their own words.", from: "Artisan Story" },
  { q: "Where, and which community?", a: "The community and place it came from, recorded when the bracelet was registered.", from: "Bracelet Details" },
  { q: "What do the colours, patterns and techniques mean?", a: "Explanations from the community itself, not invented decoration.", from: "Cultural Meaning" },
  { q: "Is it authentic?", a: "Its bracelet ID, edition and certificate are tied to its unique identity.", from: "Certificate" },
  { q: "How much value reaches the artisan?", a: "Every sale is split three ways, and the artisan's share is written to a ledger you can see per bracelet.", from: "Community Impact" },
  { q: "Does the purchase contribute to the community?", a: "A ring-fenced community share funds initiatives recorded with place, partner and status.", from: "Community Impact" }
];

const JOURNEY = [
  { title: "Community", text: "Communities are nominated, or nominate themselves, and consent comes first." },
  { title: "Artisan", text: "The artisan is the documented creator: name, community, biography and craft history." },
  { title: "Craft", text: "A handcrafted bracelet in authentic Kenyan beadwork, finished to a professional standard." },
  { title: "Community Station", text: "Making meets registration: material support, NFC registration, story capture and quality control." },
  { title: "NFC", text: "A discreet tag gives the bracelet a unique digital identity." },
  { title: "Digital Story", text: "Photo, audio and video captured on the spot, with transcriptions and subtitles." },
  { title: "Digital Passport", text: "ID, edition, artisan, community, story, authentication, impact and journey on one page." },
  { title: "Marketplace", text: "Story first, then checkout. Customers meet the person before the price." },
  { title: "Customer", text: "Taps a phone on the bracelet. A mobile web page opens. No app needed." },
  { title: "Community Impact", text: "A ring-fenced contribution toward agreed initiatives, recorded with evidence." }
];

const ROADMAP = [
  { name: "Launch", text: "The first bracelets are registered, activated and carrying their passports now." },
  { name: "Expand", text: "A Kenyan cultural product network: jewellery, leather, textiles, art and home products." },
  { name: "Globalise", text: "Diaspora, ethical consumers, collectors, museums, hospitality and international retailers." },
  { name: "Build the platform", text: "Artisans, communities, stories, products, customers, institutions and impact, together." }
];

const SAFEGUARDS = [
  "Community consent",
  "Cultural attribution",
  "Fair compensation",
  "Intellectual and cultural rights",
  "Sensitive information",
  "Documentation integrity",
  "Representation",
  "Use of cultural designs",
  "Commercial permissions"
];

const CIRCLE_POINTS = [
  "Cultural stories and artisan features",
  "Product launches and limited editions",
  "Events, experiences and travel connections",
  "Rewards and behind-the-scenes content"
];

export default async function HomePage() {
  let featured: Awaited<ReturnType<typeof getFeaturedBracelet>> = null;
  let newest: Awaited<ReturnType<typeof getShopListing>>["items"] = [];
  let communities: Awaited<ReturnType<typeof getAllCommunities>> = [];
  let impact: Awaited<ReturnType<typeof getImpactSummary>> | null = null;
  let prices: Awaited<ReturnType<typeof getPriceRange>> | null = null;
  let liveDataAvailable = true;

  try {
    const [featuredRow, listing, communityRows, impactSummary, priceRange] = await Promise.all([
      getFeaturedBracelet(),
      getShopListing({ sort: "newest", pageSize: 4 }),
      getAllCommunities(),
      getImpactSummary(),
      getPriceRange()
    ]);
    featured = featuredRow;
    newest = listing.items;
    communities = communityRows;
    impact = impactSummary;
    prices = priceRange;
  } catch (error) {
    liveDataAvailable = false;
    console.error("[home] Live catalogue and impact data could not be loaded; rendering the editorial page without those sections.", error);
  }

  // The story is useful but not required to render the public landing page.
  // Keep it tied to real records and omit it if its separate query fails.
  let story: Awaited<ReturnType<typeof getFeaturedStory>> = null;
  if (liveDataAvailable && featured) {
    try {
      story = await getFeaturedStory(featured.id);
    } catch (error) {
      console.error("[home] The featured bracelet story could not be loaded; omitting that section.", error);
    }
  }

  // What an editor has promoted, for the journal band below. Optional in the same
  // way `story` is: an unpromoted journal is a normal state, not an error, and
  // the section is simply absent rather than showing an empty promise.
  let featuredStories: Awaited<ReturnType<typeof getFeaturedStories>> = [];
  try {
    featuredStories = await getFeaturedStories(3);
  } catch (error) {
    console.error("[home] Promoted journal entries could not be loaded; omitting that band.", error);
  }

  const mapCommunities = communities.map((c) => ({
    slug: c.slug,
    name: c.name,
    county: c.county,
    status: c.status,
    summary: c.summary,
    lat: c.lat,
    lon: c.lon
  }));

  return (
    <>
      {/* ═══════════════ HERO ═══════════════
          The object is the photograph now. There is no image behind it and no
          card around it: a transparent render floating in a pool of lamplight
          on the ink field, with the type set beside it. Two columns on wide
          screens, stacked with the object first on narrow ones. */}
      <section className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink">
        <div aria-hidden="true" className="light-pool light-pool-right -z-10 hidden lg:block" />
        <div aria-hidden="true" className="light-pool -z-10 lg:hidden" />
        <div aria-hidden="true" className="room-vignette -z-10" />

        <Container className="flex flex-1 flex-col justify-center pb-8 pt-28 sm:pt-32 lg:py-40">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14 xl:gap-20">
            {/* Type */}
            <div className="on-dark order-2 lg:order-1">
              <p className="eyebrow-inv animate-fade-rise flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-10 bg-brand-tint/70" />
                Kenyan craft, one piece at a time
              </p>

              <h1 className="animate-fade-rise mt-7 text-display text-bone" style={{ animationDelay: "80ms" }}>
                Every bracelet
                <br />
                is a <span className="text-brand-tint">passport</span>.
              </h1>

              <p
                className="lede animate-fade-rise mt-7 max-w-lg text-bone/70"
                style={{ animationDelay: "160ms" }}
              >
                One-off beadwork, registered with an NFC tag, carrying the name of its maker,
                the community it came from, and a published ledger of where its money went.
              </p>

              {!liveDataAvailable && (
                <p className="mt-4 text-sm text-bone/55" role="status">
                  Live catalogue details are temporarily unavailable.
                </p>
              )}

              <div
                className="animate-fade-rise mt-10 flex flex-wrap items-center gap-x-10 gap-y-5"
                style={{ animationDelay: "240ms" }}
              >
                <CtaLink href="/shop" tone="dark">
                  The Collection
                </CtaLink>
                {featured && (
                  <CtaLink href={`/bracelet/${featured.code}`} tone="dark">
                    Open a passport
                  </CtaLink>
                )}
              </div>

              <dl
                className="animate-fade-rise mt-14 grid max-w-lg grid-cols-2 gap-x-8 gap-y-7 border-t border-bone/20 pt-8 sm:grid-cols-4"
                style={{ animationDelay: "320ms" }}
              >
                {(impact
                  ? [
                      { v: impact.artisansSupported, l: "Artisans" },
                      { v: impact.communitiesSupported, l: "Communities" },
                      { v: impact.braceletsSold, l: "Pieces sold" },
                      { v: formatUSD(impact.grandTotal), l: "Value created" }
                    ]
                  : [
                      { v: "—", l: "Artisans" },
                      { v: "—", l: "Communities" },
                      { v: "—", l: "Pieces sold" },
                      { v: "—", l: "Value created" }
                    ]
                ).map((s) => (
                  <div key={s.l}>
                    <dt className="sr-only">{s.l}</dt>
                    <dd>
                      <span className="block font-display text-[1.85rem] font-medium leading-none tabular-nums text-bone">
                        {s.v}
                      </span>
                      <span className="mt-2 block font-mono text-label uppercase tracking-wider text-brand-tint/85">
                        {s.l}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* The object. In the flow on narrow screens, in the second column
                on wide ones. No wrapper box, no border, no background. */}
            {featured && (
              <div className="animate-fade-rise order-1 lg:order-2" style={{ animationDelay: "120ms" }}>
                <div className="mx-auto w-full max-w-[30rem] lg:max-w-none">
                  <HeroTap
                    featured={{
                      code: featured.code,
                      designName: featured.designName,
                      designColors: featured.designColors,
                      artisanName: featured.artisanName,
                      communityName: featured.communityName,
                      collection: featured.collection,
                      editionNumber: featured.editionNumber,
                      editionSize: featured.editionSize,
                      county: featured.county,
                      createdLabel: formatDate(featured.createdAt)
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </Container>

        <Container className="pb-10 pt-6">
          <a
            href="#story"
            className="on-dark group inline-flex items-center gap-3 font-mono text-label uppercase tracking-wider text-bone/55 transition-colors hover:text-brand-tint"
          >
            <span aria-hidden="true" className="flex h-9 w-[3px] items-start rounded-full bg-bone/20">
              <span className="block h-3 w-full animate-[hero-scroll_2.4s_ease-in-out_infinite] rounded-full bg-brand-tint/80" />
            </span>
            Follow one piece, end to end
          </a>
        </Container>
      </section>

      {/* ═══════════════ ONE PIECE, END TO END ═══════════════
          The scroll-driven story. A sticky column of documentary photographs
          beside five beats, each one a real record from this piece's passport:
          who strung it, what the pattern means, where it came from, what was
          captured with it, and what its sale paid out. */}
      {featured && story && (
        <StoryScroll
          code={featured.code}
          designName={featured.designName}
          designColors={featured.designColors}
          designStory={featured.designStory}
          designSymbolic={featured.designSymbolic}
          designTradition={featured.designTradition}
          collection={featured.collection}
          editionNumber={featured.editionNumber}
          editionSize={featured.editionSize}
          artisan={story.artisan}
          community={story.community}
          storyCount={story.storyCount}
          journeyCount={story.journeyCount}
          ledger={story.ledger}
          photos={[
            {
              ...photo("craft-bracelets"),
              src: "/img/artisan.jpg",
              width: 1672,
              height: 941,
              alt: "An artisan threading colorful beads onto a bracelet at her workbench.",
              place: "The maker",
              author: "",
              license: ""
            },
            photo("craft-beadwork"),
            photo(COMMUNITY_PHOTOS[story.community?.slug ?? ""] ?? "craft-cloth"),
            photo("place-market"),
            photo("person-village")
          ]}
        />
      )}

      {/* ═══════════════ THE ARGUMENT ═══════════════ */}
      <Section id="why" labelledBy="why-title">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <p className="eyebrow flex items-center gap-3">
                <span aria-hidden="true" className="h-px w-8 bg-brand/40" />
                The problem
              </p>
              <h2 id="why-title" className="mt-6 text-title">
                A bracelet travels. The person behind it shouldn&rsquo;t disappear.
              </h2>
              <p className="lede mt-6 max-w-md">
                Across Kenya, artisans make cultural objects carrying generations of knowledge. Once
                a piece leaves, the same six questions go unanswered. Here is where each one is
                answered.
              </p>

              <div className="mt-10 space-y-4">
                <p className="font-mono text-label uppercase tracking-wider text-stone">
                  The usual way
                </p>
                <p className="font-display text-title-sm text-stone">
                  {["Product", "Image", "Price", "Checkout"].map((w, i) => (
                    <span key={w}>
                      {i > 0 && <span className="mx-2 text-stone/50">&rarr;</span>}
                      <s className="decoration-danger decoration-1">{w}</s>
                    </span>
                  ))}
                </p>
                <p className="font-mono text-label uppercase tracking-wider text-stone">
                  The Mkenya Asili way
                </p>
                <p className="font-display text-[1.35rem] font-medium leading-snug text-brand">
                  Story <span className="text-stone/50">&rarr;</span> Person{" "}
                  <span className="text-stone/50">&rarr;</span> Culture{" "}
                  <span className="text-stone/50">&rarr;</span> Product{" "}
                  <span className="text-stone/50">&rarr;</span> Connection{" "}
                  <span className="text-stone/50">&rarr;</span> Checkout
                </p>
              </div>
            </div>

            <div>
              <WhyAccordion items={QUESTIONS} />
            </div>
          </div>
        </Container>
      </Section>

      {/* ═══════════════ PHOTO BAND ═══════════════ */}
      <section className="relative isolate bg-ink">
        <Photo
          name="craft-beadwork"
          alt="A Maasai woman wearing elaborate beadwork at a gathering in Kajiado County, Kenya."
          ratio="panorama"
          quality={74}
          sizes="100vw"
          className="h-[52vh] min-h-[340px] w-full"
          imgClassName="object-cover"
        />
        <div aria-hidden="true" className="scrim-flat absolute inset-0" />
        <Container className="absolute inset-x-0 bottom-0 pb-8">
          <p className="max-w-xl font-display text-[clamp(1.35rem,1rem+1.4vw,2rem)] leading-tight text-bone">
            The craft is the evidence. Everything the passport claims can be seen in the making.
          </p>
          <p className="mt-3 font-mono text-label uppercase tracking-wider text-bone/50">
            Kajiado County, Kenya · beadwork
          </p>
        </Container>
      </section>

      {/* ═══════════════ JOURNEY ═══════════════ */}
      <Section id="journey" tone="brand">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,5fr)] lg:gap-20">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <SectionHeader
                tone="dark"
                eyebrow="The loop"
                title="From a community to a customer, and back to the community."
                lede="Ten steps, none of which the person who made the object can skip. Follow one bracelet along its path."
              />
              <p className="mt-10 max-w-sm border-t border-bone/20 pt-6 font-display text-[1.3rem] leading-snug text-brand-tint">
                The loop closes: the impact returns to the place where the story began.
              </p>
            </div>
            <JourneyTimeline steps={JOURNEY} />
          </div>
        </Container>
      </Section>

      {/* ═══════════════ COLLECTION ═══════════════ */}
      {newest.length > 0 && (
        <Section id="collection" tone="bone" className="bg-bone-dim">
          <Container>
            <SectionHeader
              eyebrow="The Collection"
              title="Newest pieces"
              lede="Each one is made once. When it is gone, the passport stays — but the object does not return."
              action={{ href: "/shop", label: "Browse all" }}
            />
            <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
              {newest.map((item) => (
                <ProductCard key={item.code} item={item} />
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* ═══════════════ JOURNAL ═══════════════
          Whatever an editor has promoted, in the order they put it. Absent
          when nothing is promoted, which is a normal state rather than a gap
          to apologise for — the journal link in the header is always there. */}
      {featuredStories.length > 0 && (
        <Section id="journal">
          <Container>
            <SectionHeader
              eyebrow="The Journal"
              title="Stories from the people behind the work."
              lede="Reading, place and the thinking behind each piece."
              action={{ href: "/journal", label: "All stories" }}
            />
            <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-3">
              {featuredStories.map((entry) => (
                <Link key={entry.id} href={`/journal/${entry.slug}`} className="group block">
                  {entry.cover ? (
                    <div className="media media-zoom relative h-52 overflow-hidden">
                      <Image
                        src={entry.cover.url}
                        alt={entry.cover.alt}
                        width={800}
                        height={533}
                        unoptimized
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}
                  {entry.note && (
                    <p className="mt-4 font-display text-[0.9375rem] italic leading-snug text-danger">
                      {entry.note}
                    </p>
                  )}
                  <h3 className={`${entry.note ? "mt-2" : "mt-4"} text-title-sm text-ink underline-offset-8 group-hover:underline`}>
                    {entry.title}
                  </h3>
                  <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-stone">
                    {entry.summary}
                  </p>
                  <p className="mt-3 font-mono text-label uppercase tracking-wider text-stone">
                    {entry.author}
                    {entry.publishedAt ? ` · ${formatDate(entry.publishedAt)}` : ""}
                  </p>
                </Link>
              ))}
            </div>
          </Container>
        </Section>
      )}

      {/* ═══════════════ COMMUNITIES ═══════════════ */}
      <Section id="communities">
        <Container>
          <SectionHeader
            eyebrow="Where it comes from"
            title="Communities, each with its own craft."
            lede="Select a place on the map to see what it is known for."
          />
          {liveDataAvailable ? (
            <CommunityMap communities={mapCommunities} />
          ) : (
            <p className="mt-8 text-sm text-stone" role="status">
              Live community records are temporarily unavailable.
            </p>
          )}
        </Container>
      </Section>

      {/* ═══════════════ IMPACT ═══════════════ */}
      <Section id="impact" tone="brand">
        <Container>
          <SectionHeader
            tone="dark"
            eyebrow="The ledger"
            title="Follow the money from one bracelet."
            lede="Every sale is split three ways and written to a record. Move the slider to see how a price divides."
          />

          {prices ? (
            <div className="mt-14">
              <SplitCalculator {...prices} />
            </div>
          ) : (
            <p className="mt-8 text-sm text-bone/65" role="status">
              The live price calculation is temporarily unavailable.
            </p>
          )}

          {impact && <div className="mt-20 border-t border-bone/20 pt-12">
            <Rule label="Recorded totals" tone="dark" />
            <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              <Stat tone="dark" value={impact.artisansSupported} label="Artisans supported" />
              <Stat tone="dark" value={impact.communitiesSupported} label="Partner communities" />
              <Stat tone="dark" value={impact.braceletsSold} label="Bracelets sold" />
              <Stat tone="dark" value={formatUSD(impact.grandTotal)} label="Total value created" />
            </div>
            <div className="mt-10">
              <CtaLink href="/impact" tone="dark">
                See the full impact ledger
              </CtaLink>
            </div>
          </div>}
        </Container>
      </Section>

      {/* ═══════════════ THE RULE ═══════════════
          The brand's actual principle, set as pure typography. This is the
          line the whole platform is built on, so it gets the whole screen. */}
      <Section id="rule" tone="ink" className="overflow-hidden">
        <Container>
          <h2 className="text-display text-bone">
            Never act
            <br />
            the culture.{" "}
            <span className="text-brand">Document it.</span>
          </h2>

          <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-20">
            <GoldenRule />
            <div>
              <p className="font-display text-[1.35rem] leading-snug text-bone/85">
                Not every cultural practice needs to become commercial. Some knowledge may stay private
                or community-restricted — and that is the correct outcome, not a failure of reach.
              </p>
              <p className="mt-6 font-mono text-label uppercase tracking-wider text-bone/60">
                The safeguards we hold ourselves to
              </p>
              <ul className="mt-5 flex flex-wrap gap-2.5" aria-label="Cultural safeguards">
                {SAFEGUARDS.map((s) => (
                  <li
                    key={s}
                    className="border border-bone/20 px-3.5 py-1.5 font-mono text-label uppercase tracking-wider text-bone/65"
                  >
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </Section>

      {/* ═══════════════ CIRCLE ═══════════════ */}
      <Section id="circle">
        <Container>
          <div className="grid gap-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-20">
            <div>
              <SectionHeader
                eyebrow="Optional, always"
                title="Join the Asili Circle, if you want to."
                lede="After the tap, a customer can choose to belong to a community of people who carry Kenyan culture with them."
              />
              <ul className="mt-10 border-t border-ink/15">
                {CIRCLE_POINTS.map((p) => (
                  <li
                    key={p}
                    className="flex items-center gap-4 border-b border-ink/15 py-4 font-display text-[1.2rem] text-ink"
                  >
                    <Arrow className="text-brand" />
                    {p}
                  </li>
                ))}
              </ul>
              <p className="mt-6 max-w-md text-[0.9375rem] leading-relaxed text-stone">
                Participation is voluntary. Nobody is added by buying a bracelet.
              </p>
              <div className="mt-8">
                <CtaLink href="/circle">Explore the Circle</CtaLink>
              </div>
            </div>

            <figure>
              <div className="border border-ink/15 bg-bone-dim p-6 sm:p-8">
                <svg
                  viewBox="0 0 520 230"
                  role="img"
                  aria-label="A recorded journey: made in Samburu, activated in Nairobi, worn in Manchester."
                  className="h-auto w-full"
                >
                  <path
                    d="M60 160 C120 120 160 120 215 128 C310 142 360 60 430 62"
                    fill="none"
                    stroke="rgb(var(--brand-rgb))"
                    strokeWidth="1.6"
                    strokeDasharray="2 7"
                    strokeLinecap="round"
                  />
                  <circle cx="60" cy="160" r="6" fill="rgb(var(--danger-rgb))" />
                  <circle cx="215" cy="128" r="6" fill="rgb(var(--brand-deep-rgb))" />
                  <circle cx="430" cy="62" r="6" fill="rgb(var(--brand-rgb))" />
                  <g
                    fontFamily="var(--font-mono), monospace"
                    fontSize="11.5"
                    letterSpacing="1.2"
                    fill="rgb(var(--stone-rgb))"
                    textAnchor="middle"
                  >
                    <text x="60" y="194">
                      MADE IN SAMBURU
                    </text>
                    <text x="215" y="162">
                      ACTIVATED IN NAIROBI
                    </text>
                    <text x="430" y="98">
                      WORN IN MANCHESTER
                    </text>
                  </g>
                </svg>
              </div>
              <figcaption className="mt-4 text-meta leading-relaxed text-stone">
                A journey as we record it. Location data is aggregated and never shows exact homes,
                addresses or private customer information.
              </figcaption>
            </figure>
          </div>
        </Container>
      </Section>

      {/* ═══════════════ ROADMAP ═══════════════ */}
      <Section tone="brand">
        <Container>
          <SectionHeader
            tone="dark"
            eyebrow="Where this is going"
            title="The bracelet is the first product, not the last."
            lede="A single object that carries identity, provenance and proof. The same record works for leather, textiles, art and home goods."
          />
          <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {ROADMAP.map((r, i) => (
              <li key={r.name} className="border-t border-bone/25 pt-5">
                <span className="font-mono text-label tabular-nums text-brand-tint">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-3 font-display text-title-sm text-bone">{r.name}</h3>
                <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-bone/60">{r.text}</p>
              </li>
            ))}
          </ol>

          <p className="mt-20 max-w-3xl border-t border-bone/20 pt-12 font-display text-[clamp(1.6rem,1.1rem+2vw,2.6rem)] leading-[1.12] text-bone">
            Every product carries a story.{" "}
            <span className="text-brand-tint">The story belongs to the people who lived it.</span>
          </p>
        </Container>
      </Section>
    </>
  );
}
