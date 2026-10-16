"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useScroll,
  useTransform,
} from "framer-motion";
import { Container, Section } from "@/components/ui/Container";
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

type Beat = {
  key: string;
  label: string;
  title: string;
  body: string;
  note?: string;
  rows: { k: string; v: React.ReactNode; mono?: boolean }[];
  stats?: { label: string; value: React.ReactNode }[];
  link?: { href: string; label: string };
  swatches?: string[];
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

/** The colourway of this piece, as beads — the same palette the hero renders. */
function Swatches({ colors }: { colors: string[] }) {
  const names = colors.filter(isBeadColor).slice(0, 6);
  if (names.length === 0) return null;
  return (
    <div className="mt-7 flex flex-wrap items-center gap-2.5">
      {names.map((n) => (
        <span key={n} className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 rounded-full ring-1 ring-ink/15"
            style={{ backgroundColor: beadHex(n) }}
          />
          <span className="font-mono text-label uppercase tracking-wider text-stone">{n}</span>
        </span>
      ))}
    </div>
  );
}

/** A beat, revealed as it comes into the reading position. */
function BeatBlock({ beat, n, onActive }: { beat: Beat; n: number; onActive: () => void }) {
  return (
    <div className="scroll-mt-28 border-t border-ink/12 py-10 sm:py-12" id={`story-${beat.key}`}>
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        onViewportEnter={onActive}
        transition={{ duration: 0.6, ease: EASE }}
        className="relative pl-14 sm:pl-[4.5rem]"
      >
        <span className="absolute left-0 top-0 grid h-9 w-9 place-items-center rounded-full border border-brand-deep/40 bg-bone font-mono text-label tabular-nums text-brand-deep">
          {String(n).padStart(2, "0")}
        </span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-mono text-label uppercase tracking-[0.16em] text-brand">{beat.label}</p>
          <span aria-hidden="true" className="h-px w-8 bg-brand/60" />
          <p className="font-mono text-label uppercase tracking-wider text-stone">The bracelet record</p>
        </div>
        <h3 className="mt-3 max-w-2xl font-display text-[clamp(1.65rem,1.35rem+1vw,2.35rem)] leading-[1.08] text-balance text-ink">
          {beat.title}
        </h3>
        <p className="mt-4 max-w-2xl text-[1rem] leading-relaxed text-stone sm:text-[1.05rem]">{beat.body}</p>

        {beat.swatches ? <Swatches colors={beat.swatches} /> : null}

        {beat.note ? (
          <blockquote className="mt-6 max-w-2xl border-l-2 border-brand-deep/60 bg-bone-dim/60 px-5 py-4 font-display text-[1.12rem] leading-relaxed text-ink sm:px-6 sm:py-5 sm:text-[1.25rem]">
            {beat.note}
          </blockquote>
        ) : null}

        {beat.stats && (
          <dl className={`mt-6 grid max-w-2xl grid-cols-2 gap-x-5 gap-y-5 border-y border-ink/10 py-5 ${beat.stats.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {beat.stats.map((stat) => (
              <div key={stat.label}>
                <dt className="font-mono text-label uppercase tracking-wider text-stone">{stat.label}</dt>
                <dd className="mt-1.5 font-display text-[1.55rem] leading-tight tabular-nums text-ink">{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {beat.rows.length > 0 && (
          <dl className="mt-6 grid max-w-2xl gap-x-6 sm:grid-cols-2">
            {beat.rows.map((row) => (
              <div key={row.k} className="border-t border-ink/10 py-3">
                <dt className="font-mono text-label uppercase tracking-wider text-stone">{row.k}</dt>
                <dd className={`mt-1.5 text-[0.9375rem] leading-relaxed text-ink ${row.mono === false ? "" : "font-mono tabular-nums"}`}>
                  {row.v}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {beat.link && (
          <Link
            href={beat.link.href}
            className="mt-6 inline-flex min-h-11 items-center gap-3 border-b border-brand/30 pr-1 font-mono text-label uppercase tracking-wider text-brand transition-colors hover:border-brand hover:text-ink"
          >
            {beat.link.label}
            <span aria-hidden="true">↗</span>
          </Link>
        )}
      </motion.div>
    </div>
  );
}

/**
 * One bracelet's story, told end to end as the reader scrolls.
 *
 * A sticky column of documentary photographs cross-fades between beats on the
 * left; the beats themselves run down the right. Every line is a record from
 * this piece's own passport — the artisan's profile, the design's documented
 * meaning, the community, the story unlocks and the sale ledger. Nothing here
 * is written for effect, and if a record is missing its beat says so instead
 * of filling the gap.
 *
 * On narrow screens the sticky column is dropped and the beats read as an
 * ordinary vertical section; the photographs become a single static plate
 * above them.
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
    ledger,
    photos
  } = props;

  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 78%", "end 62%"]
  });
  const [active, setActive] = useState(0);

  const railFill = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  const beats: Beat[] = [
    {
      key: "maker",
      label: "The maker",
      title: artisan ? `Strung by ${artisan.name}.` : "The maker is recorded, not invented.",
      body: artisan
        ? artisan.bio
        : "This piece has no artisan profile attached to it yet. The platform leaves the space empty rather than filling it with a plausible-sounding name.",
      note: artisan ? `“${artisan.quote}”` : undefined,
      rows: artisan
        ? [
            { k: "Specialisation", v: artisan.specialization, mono: false },
            { k: "From", v: artisan.origin, mono: false }
        ]
        : [],
      stats: artisan
        ? [
            { label: "Years active", value: artisan.yearsActive },
            { label: "Pieces made", value: artisan.piecesMade },
            { label: "Countries reached", value: artisan.countriesReached }
          ]
        : undefined,
      link: artisan ? { href: "/artisan", label: "Every artisan we document" } : undefined
    },
    {
      key: "craft",
      label: "The pattern",
      title: `${designName}, and what its colours mean.`,
      body: designSymbolic || designStory,
      note: designTradition || undefined,
      swatches: designColors.split(",").map((c) => c.trim()).filter(Boolean),
      rows: [
        { k: "Collection", v: collection, mono: false },
        { k: "Edition", v: `${editionNumber} of ${editionSize}` },
        { k: "Tag", v: code }
      ]
    },
    {
      key: "community",
      label: "The place",
      title: community ? `${community.name}, ${community.county}.` : "The place is registered with the piece.",
      body: community
        ? community.summary
        : "No community record is attached to this piece, so the passport says so rather than guessing at a county.",
      rows: community
        ? [
            { k: "Community", v: community.name, mono: false },
            { k: "County", v: community.county, mono: false },
            { k: "Country", v: "Kenya", mono: false }
          ]
        : [],
      link: community ? { href: `/communities/${community.slug}`, label: "The community page" } : undefined
    },
    {
      key: "story",
      label: "The passport",
      title: "What travels with it, and what it has seen.",
      body: `The tag on this bracelet opens its passport: ${
        storyCount > 0
          ? `${storyCount} stor${storyCount === 1 ? "y" : "ies"} recorded with it — the maker's own voice, the culture around the pattern, and what the piece has meant.`
          : "no stories recorded with it yet."
      } ${
        journeyCount > 0
          ? `It has also been logged in ${journeyCount} place${journeyCount === 1 ? "" : "s"}, so the route it has travelled is on the record.`
          : "It has not been logged in transit yet."
      }`,
      stats: [
        { label: "Stories captured", value: storyCount },
        { label: "Places recorded", value: journeyCount }
      ],
      rows: [],
      link: { href: `/bracelet/${code}`, label: "Open the passport" }
    },
    {
      key: "impact",
      label: "The ledger",
      title: "Where its money landed.",
      body:
        ledger.length > 0
          ? "When a piece sells, the split is written to its ledger line by line. This is what this one recorded."
          : "This piece has not sold yet, so there is no ledger for it. The site's whole ledger is published anyway.",
      stats:
        ledger.length > 0
          ? BUCKET_ORDER.filter((b) => ledger.some((l) => l.bucket === b)).map((b) => ({
              label: BUCKET_LABEL[b] ?? b,
              value: formatUSD(ledger.find((l) => l.bucket === b)?.totalUSD ?? 0)
            }))
          : [{ label: "Ledger entries", value: 0 }],
      rows: [],
      link: { href: "/impact", label: "See the whole ledger" }
    }
  ];
  const renderBeat = (index: number) => (
    <BeatBlock
      key={beats[index].key}
      beat={beats[index]}
      n={index + 1}
      onActive={() => setActive(index)}
    />
  );

  return (
    <Section id="story" labelledBy="story-title" className="overflow-hidden">
      <Container>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16 xl:gap-24">
          <div className="lg:col-span-2">
            <p className="eyebrow flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-brand/40" />
              One piece, end to end
            </p>
            <h2 id="story-title" className="mt-6 max-w-2xl text-title text-balance">
              Follow a single bracelet from the hands that strung it to the ledger it writes.
            </h2>
            <p className="lede mt-6 max-w-lg">
              Everything below is a record, not a story about a record. This is {designName},{" "}
              {editionNumber} of {editionSize}.
            </p>
          </div>
        </div>

        <div ref={ref} className="mt-10 lg:mt-0">
          <div className="grid items-center gap-8 border-b border-ink/12 pb-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:pb-12 xl:gap-20">
            {photos[0] && (
              <figure className="relative aspect-[16/11] overflow-hidden bg-bone-deep lg:aspect-[4/5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photos[0].src}
                  alt={photos[0].alt}
                  width={photos[0].width}
                  height={photos[0].height}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-ink/75 to-transparent p-4 pt-12 text-[0.6875rem] leading-snug text-bone/80">
                  <span>{photos[0].place}</span>
                  {photos[0].author && <span className="text-right text-bone/60">{photos[0].author}</span>}
                </figcaption>
              </figure>
            )}
            <div>
              {renderBeat(0)}
              <div className="mt-5 flex items-center gap-4 px-14 sm:px-[4.5rem]">
                <div aria-hidden="true" className="relative h-px flex-1 bg-ink/12">
                  <motion.div style={{ width: railFill }} className="absolute inset-y-0 left-0 bg-brand" />
                </div>
                <p className="shrink-0 font-mono text-label uppercase tracking-wider text-brand">
                  {String(active + 1).padStart(2, "0")} / {String(beats.length).padStart(2, "0")}
                  <span className="sr-only"> — {beats[active]?.label}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-x-12 lg:grid-cols-2 xl:gap-x-20">
            {renderBeat(1)}
            {renderBeat(2)}
          </div>
          <div className="grid gap-x-12 lg:grid-cols-2 xl:gap-x-20">
            {renderBeat(3)}
            {renderBeat(4)}
          </div>

          <div className="border-t border-ink/12 py-12 sm:py-14">
            <p className="max-w-lg text-lead text-ink">
              The maker, pattern, place, passport and ledger stay connected to every piece.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-5">
              <Link
                href="/shop"
                className="inline-flex min-h-[48px] items-center gap-3 rounded-[3px] bg-ink px-6 text-[0.9375rem] font-medium text-bone transition-colors hover:bg-ink-soft"
              >
                Browse the collection
                <svg width="16" height="9" viewBox="0 0 18 10" fill="none" aria-hidden="true">
                  <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </Link>
              <Link href="/impact" className="link-quiet text-[0.9375rem]">
                Read the impact ledger
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
