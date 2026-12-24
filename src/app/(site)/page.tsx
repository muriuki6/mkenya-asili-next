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
import { SectionHeader, Arrow } from "@/components/ui/SectionHeader";
import { CtaLink } from "@/components/ui/Button";
import { Photo } from "@/components/media/Photo";
import { photo, COMMUNITY_PHOTOS } from "@/lib/media";
import { ProductCard } from "@/components/shop/ProductCard";
import { getPrimaryImagesBySlug } from "@/lib/queries/design-images";
import HeroTap from "@/components/home/HeroTap";
import StoryScroll from "@/components/home/StoryScroll";
import WhyAccordion from "@/components/home/WhyAccordion";
import JourneyTimeline from "@/components/home/JourneyTimeline";
import CommunityMap from "@/components/home/CommunityMap";
import SplitCalculator from "@/components/home/SplitCalculator";
import { LedgerStrip } from "@/components/home/LedgerStrip";
import { MobileLanding } from "@/components/home/MobileLanding";
import GoldenRule from "@/components/home/GoldenRule";
import { PillCta } from "@/components/home/PillCta";
import { BookLine, PeopleLine, PatternLine, BoxLine, LinkLine, BagLine } from "@/components/home/JourneyGlyphs";
import { rethrowIfDynamic } from "@/lib/dynamic";

export const metadata: Metadata = {
  title: "Mkenya Asili — Discover Kenya's Culture & Heritage",
  description: "Explore Kenya's cultural heritage through handmade crafts, artisan stories, traditional creativity and local communities. Discover the people and traditions behind every creation."
};

const QUESTIONS = [
  { q: "Who made it?", a: "A named artisan, documented as the creator, with a biography, craft history and a pull-quote in their own words.", from: "Artisan Story" },
  { q: "Where, and which community?", a: "The community and place it came from, recorded when the bracelet was registered.", from: "Bracelet Details" },
  { q: "What do the colours, patterns and techniques mean?", a: "Explanations from the community itself, not invented decoration.", from: "Cultural Meaning" },
  { q: "Is it authentic?", a: "Its bracelet ID, edition and certificate are tied to its unique identity.", from: "Certificate" },
  { q: "How much value reaches the artisan?", a: "Every sale is split three ways, and the artisan's share is written to a ledger you can see per bracelet.", from: "Community Impact" },
  { q: "Does the purchase contribute to the community?", a: "A ring-fenced community share funds initiatives recorded with place, partner and status.", from: "Community Impact" }
];

const WAY = [
  { label: "Story", icon: <BookLine /> },
  { label: "Person", icon: <PeopleLine /> },
  { label: "Culture", icon: <PatternLine /> },
  { label: "Product", icon: <BoxLine /> },
  { label: "Connection", icon: <LinkLine /> },
  { label: "Checkout", icon: <BagLine /> }
];

const STEP_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

const JOURNEY = [
  { title: "Community", text: "Communities are nominated, or nominate themselves, and consent comes first." },
  { title: "Artisan", text: "The artisan is the documented creator: name, community, biography and craft history." },
  { title: "Craft", text: "A handcrafted bracelet in authentic Kenyan beadwork, finished to a professional standard." },
  { title: "Community Station", text: "Making meets registration: material support, NFC registration, story capture and quality control." },
  { title: "Mkenya Asili", text: "Technology, materials & operations that connect artisans to the world." },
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

const ico = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
function RowIcon({ name }: { name: "book" | "tag" | "calendar" | "star" | "rocket" | "trend" | "globe" | "monitor" }) {
  const paths: Record<string, React.ReactNode> = {
    book: <><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v15H5.5C4.7 19 4 18.3 4 17.5Z" /><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v15h5.5c.8 0 1.5-.7 1.5-1.5Z" /></>,
    tag: <><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.2 7.2a1 1 0 0 1-1.4 0Z" /><circle cx="8" cy="8" r="1.4" /></>,
    calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
    star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8Z" />,
    rocket: <><path d="M14 4c3.6 0 6 2.4 6 6-2.2 3.6-5 6-8.5 7l-4.5-4.5C7.9 9 10.4 6.2 14 4Z" /><circle cx="14.5" cy="9.5" r="1.5" /><path d="M7 14c-2 .3-3 1.7-3.5 4.5 2.8-.5 4.2-1.5 4.5-3.5M9 18.5c-.2 2-.8 3-1.8 3" /></>,
    trend: <><path d="M3 18 9.5 11.5l4 4L21 7" /><path d="M15 7h6v6" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" /></>,
    monitor: <><rect x="3" y="4" width="18" height="12" rx="1.5" /><path d="M9 20h6M12 16v4" /></>
  };
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...ico}>
      {paths[name]}
    </svg>
  );
}

const CIRCLE_ICONS = ["book", "tag", "calendar", "star"] as const;
const ROADMAP_ICONS = ["rocket", "trend", "globe", "monitor"] as const;

const CIRCLE_POINTS = [
  "Cultural stories and artisan features",
  "Product launches and limited editions",
  "Events, experiences and travel connections",
  "Rewards and behind-the-scenes content"
];

export default async function HomePage() {
  let featured: Awaited<ReturnType<typeof getFeaturedBracelet>> = null;
  let newest: Awaited<ReturnType<typeof getShopListing>>["items"] = [];
  let primaryImages: Awaited<ReturnType<typeof getPrimaryImagesBySlug>> = new Map();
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
    primaryImages = await getPrimaryImagesBySlug(newest.map((it) => it.designSlug));
    communities = communityRows;
    impact = impactSummary;
    prices = priceRange;
  } catch (error) {
    rethrowIfDynamic(error);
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
    rethrowIfDynamic(error);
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
    rethrowIfDynamic(error);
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

  // The featured piece as the live bracelet and its passport need it: shared by
  // the desktop hero and the phone landing, so both show the same real piece.
  const heroFeatured = featured
    ? {
        code: featured.code,
        designName: featured.designName,
        designColors: featured.designColors,
        artisanName: featured.artisanName,
        communityName: featured.communityName,
        collection: featured.collection || "The Collection",
        editionNumber: featured.editionNumber,
        editionSize: featured.editionSize,
        county: featured.county,
        createdLabel: formatDate(featured.createdAt)
      }
    : null;

  return (
    <>
      {/* Phones and tablets open with their own landing page (the hero, Newly Added,
          the categories and the newest pieces). From lg up that is replaced by the
          dark desktop hero below. Every section after the hero is the same on every
          screen size, so a phone reads on into the story, the questions, the
          communities and the impact exactly as the desktop does. */}
      <MobileLanding featured={heroFeatured} />
      <div className="max-lg:hidden">
      {/* ═══════════════ HERO ═══════════════
          The object is the photograph now. There is no image behind it and no
          card around it: a transparent render floating in a pool of lamplight
          on the ink field, with the type set beside it. Two columns on wide
          screens, stacked with the object first on narrow ones. */}
      <section className="grain relative isolate flex min-h-[calc(100svh-var(--strip-h))] flex-col overflow-hidden bg-ink">
        <div aria-hidden="true" className="light-pool light-pool-right -z-10 hidden lg:block" />
        <div aria-hidden="true" className="light-pool -z-10 lg:hidden" />
        <div aria-hidden="true" className="room-vignette -z-10" />

        <Container className="flex flex-1 flex-col justify-center pb-8 pt-28 sm:pt-32 lg:py-40">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14 xl:gap-20">
            {/* Type */}
            <div className="on-dark order-2 lg:order-1">
              <p className="eyebrow-inv animate-fade-rise flex items-start gap-3">
                <span aria-hidden="true" className="mt-2 h-px w-10 shrink-0 bg-brand-tint/70" />
                <span>A Kenyan cultural commerce, storytelling and community-impact platform.</span>
              </p>

              <h1 className="animate-fade-rise mt-7 text-display-2 text-bone" style={{ animationDelay: "80ms" }}>
                Carry the culture.
                <br />
                <span className="text-brand-tint">Discover the story.</span>
              </h1>

              <p
                className="lede animate-fade-rise mt-7 max-w-lg text-bone/70"
                style={{ animationDelay: "160ms" }}
              >
                Rooted in Kenya. Created by communities. Carried by the world.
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
            {heroFeatured && (
              <div className="animate-fade-rise order-1 lg:order-2" style={{ animationDelay: "120ms" }}>
                <div className="mx-auto w-full max-w-[30rem] lg:max-w-none">
                  <HeroTap featured={heroFeatured} />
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

      </div>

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
          collection={featured.collection || "The Collection"}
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
            photo("craft-hands-beading"),
            photo(COMMUNITY_PHOTOS[story.community?.slug ?? ""] ?? "craft-cloth"),
            photo("place-market"),
            photo("person-village")
          ]}
        />
      )}

      {/* ═══════════════ THE ARGUMENT ═══════════════ */}
      <Section
        id="why"
        labelledBy="why-title"
      >
        <Container>
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
            <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
              <p className="eyebrow flex items-center gap-4">
                <span aria-hidden="true" className="h-px flex-1 bg-brand/60" />
                The problem
                <span aria-hidden="true" className="h-px flex-1 bg-brand/60" />
              </p>
              <h2 id="why-title" className="mt-6 text-balance text-[clamp(2.05rem,1.25rem+2.5vw,3.3rem)] font-semibold leading-[1.06]">
                A bracelet travels. The person behind it shouldn&rsquo;t disappear.
              </h2>
              <p className="lede mt-6 max-w-md text-ink/80">
                Across Kenya, artisans make cultural objects carrying generations of knowledge. Once
                a piece leaves, the same six questions go unanswered. Here is where each one is
                answered.
              </p>

              <div className="mt-9 rounded-[1.5rem] bg-bone px-5 py-4 text-center ring-1 ring-brand/10 shadow-[0_14px_30px_-22px_rgb(var(--hair-rgb)/0.4)]">
                <p className="font-mono text-label uppercase tracking-[0.2em] text-stone">The usual way</p>
                <p className="mt-2 flex flex-wrap justify-center gap-y-1 font-display text-[1.2rem] text-stone">
                  {["Product", "Image", "Price", "Checkout"].map((w, i, all) => (
                    <span key={w} className="whitespace-nowrap">
                      <s className="decoration-brand/70 decoration-2">{w}</s>
                      {i < all.length - 1 && (
                        <span aria-hidden="true" className="mx-2 text-brand/60">
                          ~
                        </span>
                      )}
                    </span>
                  ))}
                </p>
              </div>

              <p className="eyebrow mt-8 flex items-center gap-4">
                <span aria-hidden="true" className="h-px flex-1 bg-brand/60" />
                The Mkenya Asili way
                <span aria-hidden="true" className="h-px flex-1 bg-brand/60" />
              </p>
              <ol className="mt-5 grid grid-cols-3 gap-x-2 gap-y-6 sm:grid-cols-6">
                {WAY.map((w, i) => (
                  <li key={w.label} className="relative flex min-w-0 flex-col items-center text-center">
                    <span
                      aria-hidden="true"
                      className="grid h-[3.25rem] w-[3.25rem] place-items-center rounded-full bg-brand-tint/70 text-brand-deep [&>svg]:h-[56%] [&>svg]:w-[56%]"
                    >
                      {w.icon}
                    </span>
                    <span className="mt-2 text-[0.8125rem] leading-tight text-ink [overflow-wrap:anywhere]">
                      {w.label}
                    </span>
                    {i < WAY.length - 1 && (
                      <svg
                        aria-hidden="true"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={
                          "absolute -right-[0.55rem] top-[1.05rem] text-brand-deep " +
                          (i % 3 === 2 ? "max-sm:hidden" : "")
                        }
                      >
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    )}
                  </li>
                ))}
              </ol>

              <div className="mt-9">
                <PillCta href="#journey">Explore the Journey</PillCta>
              </div>
            </div>

            <div className="min-w-0">
              <p className="eyebrow flex items-center gap-4">
                <span aria-hidden="true" className="h-px flex-1 bg-brand/60" />
                Frequently asked questions
                <span aria-hidden="true" className="h-px flex-1 bg-brand/60" />
              </p>
              <div className="mt-6">
                <WhyAccordion items={QUESTIONS} />
              </div>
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
      <Section
        id="journey"
        labelledBy="journey-title"
      >
        <Container>
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
            <div className="flex min-w-0 flex-col">
              <p className="eyebrow flex items-center gap-4">
                <span aria-hidden="true" className="h-px flex-1 bg-brand/60" />
                The loop
                <span aria-hidden="true" className="h-px flex-1 bg-brand/60" />
              </p>
              <h2 id="journey-title" className="mt-6 text-balance text-[clamp(2.05rem,1.25rem+2.5vw,3.3rem)] font-semibold leading-[1.06]">
                From a community to a customer, and back to the community.
              </h2>
              <p className="lede mt-6 max-w-md text-ink/80">
                {STEP_WORDS[JOURNEY.length] ?? JOURNEY.length} steps, none of which the person who made
                the object can skip. Follow one bracelet along its path.
              </p>
              <span aria-hidden="true" className="mt-7 block h-px w-44 max-w-full bg-gradient-to-r from-[#B8892C] to-transparent" />
              <p className="mt-7 max-w-sm font-display text-[1.45rem] italic leading-snug text-ink">
                The loop closes: the impact returns to the place where the story began.
              </p>
              <div className="mt-8">
                <PillCta href="/shop">Explore the Journey</PillCta>
              </div>

              <div className="mt-auto pt-12">
                <div className="mx-auto w-full max-w-[26rem] overflow-hidden rounded-t-[999px] border-[7px] border-b-0 border-brand lg:mx-0">
                  <Photo
                    name="craft-bracelet"
                    ratio="land"
                    sizes="(min-width: 1024px) 26rem, 90vw"
                    className="w-full"
                    imgClassName="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
            <div className="min-w-0">
              <JourneyTimeline steps={JOURNEY} />
            </div>
          </div>
        </Container>
      </Section>

      {/* ═══════════════ COLLECTION ═══════════════ */}
      {newest.length > 0 && (
        <Section id="collection" tone="bone" className="bg-bone-dim max-lg:hidden">
          <Container>
            <SectionHeader
              eyebrow="The Collection"
              title="Newest pieces"
              lede="Each one is made once. When it is gone, the passport stays — but the object does not return."
              action={{ href: "/shop", label: "Browse all" }}
            />
            <div className="snap-row -mx-4 mt-8 gap-4 px-4 pb-3 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-12 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
              {newest.map((item) => (
                <div key={item.code} className="w-[76vw] max-w-[19rem] flex-none snap-item sm:w-auto sm:max-w-none">
                  <ProductCard item={item} image={primaryImages.get(item.designSlug) ?? null} />
                </div>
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
            <div className="snap-row -mx-4 mt-8 gap-4 px-4 pb-3 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-3 sm:gap-x-6 sm:gap-y-12 sm:overflow-visible sm:px-0 sm:pb-0">
              {featuredStories.map((entry) => (
                <Link key={entry.id} href={`/journal/${entry.slug}`} className="group block w-[82vw] max-w-[21rem] flex-none snap-item sm:w-auto sm:max-w-none">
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

      {/* ═══════════════ IMPACT ═══════════════
          The ledger, on paper: one bracelet's price split three ways, then the
          recorded totals. The split and every total are read from the ledger,
          not written here. */}
      <Section
        id="impact"
        labelledBy="impact-title"
      >
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <p className="eyebrow flex items-center justify-center gap-3 sm:gap-5">
              <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/70 max-[379px]:hidden sm:w-24" />
              <span className="min-w-0">The journey of every shilling</span>
              <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/70 max-[379px]:hidden sm:w-24" />
            </p>
            <h2
              id="impact-title"
              className="mt-5 text-balance font-display text-display-2 font-semibold text-ink"
            >
              Follow the money from one bracelet.
            </h2>
            <p className="lede mt-5 text-ink/80">
              One bracelet. Three meaningful contributions. A lasting impact.
            </p>
          </div>

          {prices ? (
            <div className="mt-12 sm:mt-16">
              <SplitCalculator {...prices} />
            </div>
          ) : (
            <p className="mt-8 text-center text-sm text-stone" role="status">
              The live price calculation is temporarily unavailable.
            </p>
          )}

          {impact && (
            <div className="mt-10 sm:mt-14">
              <LedgerStrip
                artisans={impact.artisansSupported}
                communities={impact.communitiesSupported}
                bracelets={impact.braceletsSold}
                totalUSD={impact.grandTotal}
              />
              <div className="mt-8 flex justify-center">
                <CtaLink href="/impact">See the full impact ledger</CtaLink>
              </div>
            </div>
          )}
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
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-20">
            <div>
              <SectionHeader
                eyebrow="Optional, always"
                title="Join the Asili Circle, if you want to."
                lede="After the tap, a customer can choose to belong to a community of people who carry Kenyan culture with them."
              />
              <ul className="mt-8 space-y-2.5">
                {CIRCLE_POINTS.map((p, i) => (
                  <li key={p}>
                    <Link
                      href="/circle"
                      className="group flex items-center gap-4 rounded-[1.25rem] bg-white px-4 py-3 text-[0.95rem] text-ink ring-1 ring-brand/10 shadow-[0_18px_40px_-30px_rgb(var(--hair-rgb)/0.5)] transition-[box-shadow,--tw-ring-color] hover:ring-brand/40"
                    >
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-tint/60 text-brand">
                        <RowIcon name={CIRCLE_ICONS[i % CIRCLE_ICONS.length]} />
                      </span>
                      <span className="min-w-0 flex-1">{p}</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="mr-2 text-stone transition-transform group-hover:translate-x-0.5" {...ico}>
                        <path d="m9 6 6 6-6 6" />
                      </svg>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-6 max-w-xs border-l-2 border-brand/50 pl-4 text-[0.875rem] leading-relaxed text-stone">
                Participation is voluntary. Nobody is added by buying a bracelet.
              </p>
              <Link href="/circle" className="mt-5 inline-flex items-center gap-2 border-b border-brand/40 pb-0.5 text-[0.875rem] font-medium text-brand transition-colors hover:border-brand hover:text-ink">
                Explore the Circle <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>

            <figure>
              <div className="relative overflow-hidden rounded-[1.75rem] bg-white p-4 ring-1 ring-brand/10 shadow-[0_30px_70px_-40px_rgb(var(--hair-rgb)/0.55)] sm:p-6">
                <svg
                  viewBox="0 0 520 260"
                  role="img"
                  aria-label="A recorded journey: made in Samburu, activated in Nairobi, on to Mombasa, now in Manchester."
                  className="-mx-4 -mb-4 h-auto w-[calc(100%+2rem)] max-w-none sm:-mx-6 sm:-mb-6 sm:w-[calc(100%+3rem)]"
                >
                  {/* distant hills and an acacia, drawn in sand tones */}
                  <path d="M0 215 C60 170 110 165 170 200 C230 150 300 140 360 190 C410 165 470 170 520 205 V260 H0Z" fill="#EFE3D2" />
                  <path d="M0 232 C80 205 150 210 220 228 C300 200 400 205 520 232 V260 H0Z" fill="#E8D8C2" />
                  <g fill="#D9C4A5" opacity="0.9">
                    <rect x="446" y="188" width="4" height="30" />
                    <path d="M414 192c10-14 50-14 70 0-20-5-50-5-70 0Z" />
                    <path d="M424 184c10-12 40-12 56 0-16-4-40-4-56 0Z" />
                  </g>
                  <path
                    d="M72 168 C110 150 140 142 190 144 C250 146 270 118 305 108 C350 96 395 70 455 60"
                    fill="none"
                    stroke="rgb(var(--brand-rgb))"
                    strokeWidth="1.6"
                    strokeDasharray="1.5 6"
                    strokeLinecap="round"
                  />
                  {[
                    [72, 168],
                    [190, 144],
                    [305, 108],
                    [455, 60]
                  ].map(([x, y]) => (
                    <g key={x} transform={`translate(${x} ${y})`}>
                      <path d="M0 0C-7-9-9-14-9-19a9 9 0 0 1 18 0c0 5-2 10-9 19Z" fill="rgb(var(--brand-deep-rgb))" />
                      <circle cy="-19" r="3.4" fill="#FAF7F1" />
                    </g>
                  ))}
                  <g
                    fontFamily="var(--font-mono), monospace"
                    fontSize="12"
                    letterSpacing="1.2"
                    fill="rgb(var(--stone-rgb))"
                    textAnchor="middle"
                  >
                    <text x="72" y="196">MADE IN</text><text x="72" y="210">SAMBURU</text>
                    <text x="190" y="172">ACTIVATED IN</text><text x="190" y="186">NAIROBI</text>
                    <text x="305" y="136">ON TO</text><text x="305" y="150">MOMBASA</text>
                    <text x="455" y="88">NOW IN</text><text x="455" y="102">MANCHESTER</text>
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
      <Section>
        <Container>
          <SectionHeader
            eyebrow="Our journey"
            title="The bracelet is the first product, not the last."
            lede="A single object that carries identity, provenance and proof. The same record works for leather, textiles, art and home goods."
          />
          <ol className="snap-row -mx-4 mt-8 gap-4 px-4 pb-3 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {ROADMAP.map((r, i) => (
              <li key={r.name} className="paper-card relative flex w-[78vw] max-w-[20rem] flex-none snap-item flex-col p-6 sm:w-auto sm:max-w-none">
                <div className="flex items-start justify-between">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-bone-dim font-mono text-label tabular-nums text-stone">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-brand"><RowIcon name={ROADMAP_ICONS[i % ROADMAP_ICONS.length]} /></span>
                </div>
                <h3 className="mt-5 font-display text-title-sm text-ink">{r.name}</h3>
                <p className="mt-2.5 flex-1 text-[0.9375rem] leading-relaxed text-stone">{r.text}</p>
                <div className="mt-6 flex items-center justify-between">
                  <span aria-hidden="true" className="h-px w-8 bg-brand/60" />
                  <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-full border border-brand/40 text-brand">
                    <svg width="12" height="12" viewBox="0 0 24 24" {...ico}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </span>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-16 max-w-3xl border-t border-ink/10 pt-10 font-display text-[clamp(1.6rem,1.1rem+2vw,2.6rem)] leading-[1.12] text-ink">
            Every product carries a story.{" "}
            <span className="text-brand">The story belongs to the people who lived it.</span>
          </p>
        </Container>
      </Section>
    </>
  );
}
