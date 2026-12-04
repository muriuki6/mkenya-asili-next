"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import clsx from "clsx";
import { Container, Section } from "@/components/ui/Container";
import { PillCta } from "@/components/home/PillCta";
import { ArtisanGlyph, BagGlyph, CommunityGlyph, PlatformGlyph } from "@/components/home/LedgerGlyphs";
import { BookLine, BoxLine } from "@/components/home/JourneyGlyphs";
import { GlobeLine } from "@/components/artisan/ArtisanGlyphs";
import { formatUSD } from "@/lib/money";
import { beadHex, isBeadColor } from "@/lib/bead-colors";

type BeatPhoto = {
  src: string;
  width: number;
  height: number;
  alt: string;
  place: string;
  author: string;
  license: string;
};

export type StoryScrollProps = {
  code: string;
  designName: string;
  designColors: string;
  designStory: string;
  designSymbolic: string;
  designTradition: string;
  collection: string;
  editionNumber: number;
  editionSize: number;
  artisan: {
    name: string;
    origin: string;
    specialization: string;
    yearsActive: number;
    piecesMade: number;
    countriesReached: number;
    quote: string;
    bio: string;
  } | null;
  community: {
    slug: string;
    name: string;
    county: string;
    summary: string;
  } | null;
  storyCount: number;
  journeyCount: number;
  ledger: { bucket: string; totalUSD: number }[];
  photos: BeatPhoto[];
};

const BUCKET_LABEL: Record<string, string> = {
  ARTISAN: "To the maker",
  PLATFORM: "Platform and operations",
  COMMUNITY: "To the community"
};

const BUCKET_ORDER = ["ARTISAN", "COMMUNITY", "PLATFORM"];

const EASE = [0.22, 0.61, 0.36, 1] as const;

/**
 * Small round crops (176px, shown at 56px) of the documentary photographs
 * supplied by the site owner. They illustrate the craft and the place; they are
 * not portraits of the named artisan, so they carry no description of their own.
 */
const THUMBS: Record<string, string> = {
  maker: "/img/record-maker-sm.webp",
  craft: "/img/record-pattern-sm.webp",
  community: "/img/record-leather-sm.webp",
  story: "/img/record-people-sm.webp"
};

const BEATS = [
  { key: "maker", label: "Maker" },
  { key: "craft", label: "Pattern" },
  { key: "community", label: "Place" },
  { key: "story", label: "Passport" },
  { key: "impact", label: "Ledger" }
] as const;

/** Beads wear the piece's own colours; text on a bead is dark or light to stay legible. */
function onBead(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.6 ? "#1A1A1F" : "#FFFFFF";
}

/* ───────────── small marks ───────────── */

function CalendarLine({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="flex-none">
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  );
}

function PinLine({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="flex-none">
      <path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21Z" />
      <circle cx="12" cy="9.500" r="2.500" />
    </svg>
  );
}

/* ───────────── pieces of a card ───────────── */

/**
 * One record as a compact card: a small round photograph ringed in a bead of the
 * piece's colour, the beat's number and name, the title, then the record itself.
 * The card is a flex column so its link always sits at the bottom.
 */
function Card({
  beatKey,
  index,
  bead,
  title,
  className,
  children
}: {
  beatKey: (typeof BEATS)[number]["key"];
  index: number;
  bead: string;
  title: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const thumb = THUMBS[beatKey];
  const beat = BEATS[index];
  return (
    <motion.article
      id={`story-${beatKey}`}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.5, ease: EASE, delay: (index % 3) * 0.05 }}
      className={clsx(
        "flex min-w-0 scroll-mt-28 flex-col rounded-[1.5rem] bg-white p-4 ring-1 ring-brand/10 shadow-[0_26px_60px_-42px_rgb(var(--hair-rgb)/0.55)] sm:p-5",
        className
      )}
    >
      <header className="flex items-center gap-3.5">
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb}
            alt=""
            width={56}
            height={56}
            loading="lazy"
            decoding="async"
            className="h-14 w-14 flex-none rounded-full object-cover"
            style={{ boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${bead}` }}
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid h-14 w-14 flex-none place-items-center rounded-full bg-brand-tint/60 text-brand"
            style={{ boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${bead}` }}
          >
            <BagGlyph size={26} />
          </span>
        )}
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-label uppercase tracking-[0.12em] text-brand-deep">
            <span
              aria-hidden="true"
              className="grid h-5 w-5 flex-none place-items-center rounded-full text-[0.6875rem] font-semibold lining-nums tabular-nums"
              style={{ backgroundColor: bead, color: onBead(bead) }}
            >
              {index + 1}
            </span>
            <span className="min-w-0 [overflow-wrap:anywhere]">The {beat.label.toLowerCase()}</span>
          </p>
          <h3 className="mt-1 [overflow-wrap:anywhere] font-display text-[clamp(1.1rem,1rem+0.45vw,1.35rem)] font-semibold leading-snug text-ink">
            {title}
          </h3>
        </div>
      </header>
      {children}
    </motion.article>
  );
}

function Body({ children, lines = 3 }: { children: React.ReactNode; lines?: 2 | 3 | 4 }) {
  return (
    <p
      className={clsx(
        "mt-3 [overflow-wrap:anywhere] text-[0.9375rem] leading-relaxed text-stone",
        lines === 2 && "line-clamp-2",
        lines === 3 && "line-clamp-3",
        lines === 4 && "line-clamp-3 lg:line-clamp-4"
      )}
    >
      {children}
    </p>
  );
}

/** The pink panel carrying a quotation or the tradition behind a pattern. */
function Quote({ children }: { children: React.ReactNode }) {
  return (
    <blockquote className="mt-3 border-l-2 border-brand bg-brand-tint/35 py-2 pl-3 pr-3">
      <p className="line-clamp-2 min-w-0 [overflow-wrap:anywhere] font-display text-[0.9375rem] italic leading-snug text-ink">{children}</p>
    </blockquote>
  );
}

/** A figure with its label, in a row of equal cells. */
function Cells({ rows }: { rows: { v: React.ReactNode; k: string }[] }) {
  return (
    <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] divide-x divide-ink/10 overflow-hidden rounded-xl bg-brand-tint/30 py-2">
      {rows.map((r) => (
        <div key={r.k} className="flex min-w-0 flex-col-reverse px-2 text-center">
          <dt className="mt-0.5 [overflow-wrap:anywhere] font-mono text-label uppercase tracking-[0.04em] text-stone">{r.k}</dt>
          <dd className="[overflow-wrap:anywhere] font-display text-[1.3rem] font-semibold leading-none lining-nums tabular-nums text-ink">{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Plain label/value pairs (specialisation, collection, county...). */
function Facts({ rows }: { rows: { k: string; v: React.ReactNode }[] }) {
  return (
    <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-x-4 gap-y-2">
      {rows.map((r) => (
        <div key={r.k} className="min-w-0">
          <dt className="font-mono text-label uppercase tracking-wider text-stone">{r.k}</dt>
          <dd className="mt-0.5 [overflow-wrap:anywhere] text-[0.9375rem] font-medium leading-snug text-ink">{r.v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The quiet text link that closes a card. It stays a full-size tap target. */
function MoreLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="mt-auto pt-2">
      <Link
        href={href}
        className="inline-flex min-h-[44px] items-center gap-2 font-mono text-label uppercase tracking-wider text-brand-deep transition-colors hover:text-ink"
      >
        {children}
        <span aria-hidden="true">&rarr;</span>
      </Link>
    </div>
  );
}

/**
 * One bracelet's record, told end to end as five small cards.
 *
 * Every line is a record from this piece's own passport: the artisan's profile,
 * the design's documented meaning, the community, the story unlocks and the
 * sale ledger. If a record is missing its card says so instead of filling the
 * gap. Long records are shortened on the card and read in full on the passport
 * page that each card links to. A string of five beads in the piece's own
 * colours numbers the cards and jumps to each.
 */
export default function StoryScroll(props: StoryScrollProps) {
  const {
    code,
    designName,
    designColors,
    designStory,
    designSymbolic,
    designTradition,
    collection,
    editionNumber,
    editionSize,
    artisan,
    community,
    storyCount,
    journeyCount,
    ledger
  } = props;

  const colours = designColors.split(",").map((c) => c.trim()).filter(Boolean);
  const named = colours.filter(isBeadColor);
  const beadFor = (i: number) => (named.length > 0 ? beadHex(named[i % named.length]) : "#C8102E");
  const buckets = BUCKET_ORDER.filter((b) => ledger.some((l) => l.bucket === b));
  const BUCKET_ICON: Record<string, React.ReactNode> = {
    ARTISAN: <ArtisanGlyph size={20} />,
    COMMUNITY: <CommunityGlyph size={22} />,
    PLATFORM: <PlatformGlyph size={22} />
  };

  return (
    <Section id="story" labelledBy="story-title" space="tight" className="overflow-hidden">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow flex items-center justify-center gap-3 sm:gap-5">
            <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-14" />
            <span className="min-w-0 [overflow-wrap:anywhere]">One piece, end to end</span>
            <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-14" />
          </p>
          <h2 id="story-title" className="mt-4 text-balance text-title">
            Follow a single bracelet from the hands that strung it to <span className="text-brand">the ledger it writes.</span>
          </h2>
          <p className="lede mx-auto mt-3 max-w-xl">
            Everything below is a record, not a story about a record. This is {designName}, {editionNumber} of {editionSize}.
          </p>
        </div>

        {/* The string of beads: five numbered beads in this piece's colours, each a jump link. */}
        <nav aria-label="The five parts of this bracelet's record" className="mx-auto mt-6 max-w-xl sm:mt-7">
          <ol className="relative flex items-start justify-between">
            <span aria-hidden="true" className="absolute left-5 right-5 top-5 border-t-2 border-dotted border-brand/35" />
            {BEATS.map((b, i) => {
              const bead = beadFor(i);
              return (
                <li key={b.key} className="relative">
                  <a href={`#story-${b.key}`} className="group flex min-w-[2.75rem] flex-col items-center gap-1.5">
                    <span
                      className="grid h-10 w-10 place-items-center rounded-full font-display text-[1.05rem] font-semibold lining-nums tabular-nums shadow-[0_6px_14px_-6px_rgb(var(--hair-rgb)/0.7)] ring-2 ring-white transition-transform duration-300 ease-editorial group-hover:-translate-y-0.5 group-hover:scale-110"
                      style={{ backgroundColor: bead, color: onBead(bead) }}
                    >
                      {i + 1}
                    </span>
                    <span className="font-mono text-label uppercase tracking-wider text-stone transition-colors group-hover:text-brand-deep max-[419px]:sr-only">
                      {b.label}
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-2 lg:grid-cols-6">
          {/* THE MAKER */}
          <Card
            beatKey="maker"
            index={0}
            bead={beadFor(0)}
            className="sm:col-span-2 lg:col-span-3"
            title={artisan ? `Strung by ${artisan.name}.` : "The maker is recorded, not invented."}
          >
            <Body lines={4}>
              {artisan
                ? artisan.bio
                : "This piece has no artisan profile attached to it yet. The platform leaves the space empty rather than filling it with a plausible-sounding name."}
            </Body>
            {artisan?.quote ? <Quote>&ldquo;{artisan.quote}&rdquo;</Quote> : null}
            {artisan && (
              <>
                <Cells
                  rows={[
                    { v: artisan.yearsActive, k: "Years" },
                    { v: artisan.piecesMade, k: "Pieces" },
                    { v: artisan.countriesReached, k: "Countries" }
                  ]}
                />
                <Facts
                  rows={[
                    { k: "Specialisation", v: artisan.specialization },
                    { k: "From", v: artisan.origin }
                  ]}
                />
                <MoreLink href="/communities">Meet the communities</MoreLink>
              </>
            )}
          </Card>

          {/* THE PATTERN */}
          <Card
            beatKey="craft"
            index={1}
            bead={beadFor(1)}
            className="sm:col-span-2 lg:col-span-3"
            title={`${designName}, and what its colours mean.`}
          >
            <Body lines={4}>{designSymbolic || designStory}</Body>
            {named.length > 0 && (
              <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5" aria-label="Colours of this piece">
                {named.slice(0, 6).map((n) => (
                  <li key={n} className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full ring-1 ring-ink/15" style={{ backgroundColor: beadHex(n) }} />
                    <span className="font-mono text-label uppercase tracking-wider text-stone">{n}</span>
                  </li>
                ))}
              </ul>
            )}
            {designTradition ? <Quote>{designTradition}</Quote> : null}
            <Facts
              rows={[
                { k: "Collection", v: collection },
                { k: "Edition", v: <span className="tabular-nums">{editionNumber} of {editionSize}</span> },
                { k: "Tag", v: <span className="font-mono tabular-nums">{code}</span> }
              ]}
            />
            <MoreLink href={`/bracelet/${code}`}>Read More</MoreLink>
          </Card>

          {/* THE PLACE */}
          <Card
            beatKey="community"
            index={2}
            bead={beadFor(2)}
            className="sm:col-span-1 lg:col-span-2"
            title={community ? `${community.name}, ${community.county}.` : "The place is registered with the piece."}
          >
            <Body>
              {community
                ? community.summary
                : "No community record is attached to this piece, so the passport says so rather than guessing at a county."}
            </Body>
            {community && (
              <>
                <Facts
                  rows={[
                    { k: "Country", v: "Kenya" },
                    { k: "County", v: community.county }
                  ]}
                />
                <MoreLink href={`/communities/${community.slug}`}>The community page</MoreLink>
              </>
            )}
          </Card>

          {/* THE PASSPORT */}
          <Card
            beatKey="story"
            index={3}
            bead={beadFor(3)}
            className="sm:col-span-1 lg:col-span-2"
            title="What travels with it, and what it has seen."
          >
            <Body>
              {`The tag on this bracelet opens its passport: ${
                storyCount > 0
                  ? `${storyCount} stor${storyCount === 1 ? "y" : "ies"} recorded with it — the maker's own voice, the culture around the pattern, and what the piece has meant.`
                  : "no stories recorded with it yet."
              } ${
                journeyCount > 0
                  ? `It has also been logged in ${journeyCount} place${journeyCount === 1 ? "" : "s"}, so the route it has travelled is on the record.`
                  : "It has not been logged in transit yet."
              }`}
            </Body>
            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              <div className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-tint/60 text-brand">
                  <BookLine size={20} />
                </span>
                <div className="flex min-w-0 flex-col-reverse">
                  <dt className="[overflow-wrap:anywhere] font-mono text-label uppercase tracking-[0.04em] text-stone">Stories</dt>
                  <dd className="font-display text-[1.25rem] font-semibold leading-none lining-nums tabular-nums text-ink">{storyCount}</dd>
                </div>
              </div>
              <div className="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-tint/60 text-brand">
                  <PinLine size={20} />
                </span>
                <div className="flex min-w-0 flex-col-reverse">
                  <dt className="[overflow-wrap:anywhere] font-mono text-label uppercase tracking-[0.04em] text-stone">Places</dt>
                  <dd className="font-display text-[1.25rem] font-semibold leading-none lining-nums tabular-nums text-ink">{journeyCount}</dd>
                </div>
              </div>
            </dl>
            <div className="mt-auto pt-4">
              <PillCta href={`/bracelet/${code}`}>Open the Passport</PillCta>
            </div>
          </Card>

          {/* THE LEDGER */}
          <Card
            beatKey="impact"
            index={4}
            bead={beadFor(4)}
            className="sm:col-span-2 lg:col-span-2"
            title="Where its money landed."
          >
            <Body lines={2}>
              {ledger.length > 0
                ? "When a piece sells, the split is written to its ledger line by line. This is what this one recorded."
                : "This piece has not sold yet, so there is no ledger for it. The site's whole ledger is published anyway."}
            </Body>
            <ul className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2">
              {(buckets.length > 0 ? buckets : [null]).map((b) => (
                <li key={b ?? "none"} className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl bg-brand-tint/30 px-2 py-3 text-center">
                  <span aria-hidden="true" className="grid h-9 w-9 flex-none place-items-center rounded-full bg-white text-brand">
                    {b ? BUCKET_ICON[b] : <BagGlyph size={20} />}
                  </span>
                  <p className="[overflow-wrap:anywhere] font-display text-[1.2rem] font-semibold leading-none lining-nums tabular-nums text-ink">
                    {b ? formatUSD(ledger.find((l) => l.bucket === b)?.totalUSD ?? 0) : 0}
                  </p>
                  <p className="[overflow-wrap:anywhere] font-mono text-label uppercase leading-tight tracking-wider text-stone">
                    {b ? (BUCKET_LABEL[b] ?? b) : "Ledger entries"}
                  </p>
                </li>
              ))}
            </ul>
            <MoreLink href="/impact">See the Whole Ledger</MoreLink>
          </Card>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-10 gap-y-4 rounded-[1.5rem] bg-brand-tint/40 px-5 py-5 ring-1 ring-brand/10 sm:mt-6 sm:px-8 sm:py-6">
          <p className="min-w-0 max-w-xl [overflow-wrap:anywhere] font-display text-[clamp(1.1rem,1rem+0.5vw,1.4rem)] font-semibold leading-snug text-ink">
            The maker, pattern, place, passport and ledger stay connected to every piece.
          </p>
          <div className="flex min-w-0 flex-wrap items-center gap-x-8 gap-y-3">
            <PillCta href="/shop">Browse the collection</PillCta>
            <Link href="/impact" className="link-quiet text-[0.9375rem]">
              Read the impact ledger
            </Link>
          </div>
        </div>
      </Container>
    </Section>
  );
}
