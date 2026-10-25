"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Container, Section } from "@/components/ui/Container";
import { formatUSD } from "@/lib/money";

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
};

export type StoryScrollProps = {
  code: string;
  designName: string;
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

/** Documentary photographs for each card (supplied by the site owner). */
const CARD_PHOTOS: Record<string, { src: string; alt: string; width: number; height: number; position: string }> = {
  maker: { src: "/img/record-maker.webp", alt: "A woman in beaded jewellery threading beads onto a piece of beadwork.", width: 807, height: 600, position: "50% 45%" },
  craft: { src: "/img/record-pattern.webp", alt: "A beaded bracelet in red, blue, white and yellow on a wooden surface, with acacia trees behind.", width: 900, height: 600, position: "50% 50%" },
  community: { src: "/img/record-leather.webp", alt: "A hand-finished red leather bag with beaded motifs on a workshop bench.", width: 900, height: 900, position: "52% 50%" },
  story: { src: "/img/record-people.webp", alt: "Three people in red and blue shukas looking towards Mount Kilimanjaro.", width: 900, height: 900, position: "50% 45%" },
  impact: { src: "", alt: "", width: 0, height: 0, position: "50% 50%" }
};

function BeatCard({ beat, index }: { beat: Beat; index: number }) {
  const photo = CARD_PHOTOS[beat.key];
  const hasPhoto = Boolean(photo?.src);
  const hasBand = Boolean(beat.note || beat.stats?.length || beat.rows.length || beat.link);
  return (
    <motion.article
      id={`story-${beat.key}`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.6, ease: EASE, delay: (index % 2) * 0.08 }}
      className={`paper-card story-beat-card ${hasPhoto ? "has-photo" : ""} scroll-mt-28 flex h-full flex-col overflow-hidden`}
    >
      <div className="story-beat-top grid gap-4 p-4 sm:gap-5 sm:p-5">
        {hasPhoto && (
        <div className="story-beat-photo relative w-full overflow-hidden rounded-xl bg-bone-deep">
          {photo?.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo.src}
              alt={photo.alt}
              width={photo.width}
              height={photo.height}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-editorial hover:scale-[1.04] motion-reduce:transition-none motion-reduce:hover:scale-100"
              style={{ objectPosition: photo.position }}
            />
          ) : null}
        </div>
        )}
        <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="font-mono text-label uppercase tracking-[0.16em] text-brand">{beat.label}</p>
          <span aria-hidden="true" className="h-px w-6 bg-brand/50" />
          <p className="font-mono text-label uppercase tracking-wider text-stone">The bracelet record</p>
        </div>
        <h3 className="mt-3 font-display text-[clamp(1.4rem,1.15rem+0.8vw,1.95rem)] leading-[1.1] text-balance text-ink">
          {beat.title}
        </h3>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-stone">{beat.body}</p>
        </div>
      </div>

      {hasBand && (
      <div className="story-beat-band mt-auto border-t border-ink/10 px-4 py-4 sm:px-5 sm:py-5">
        {beat.note ? (
          <blockquote className="mb-4 border-l-2 border-brand-deep/60 bg-bone-dim/60 px-4 py-3 font-display text-[0.96rem] leading-relaxed text-ink">
            {beat.note}
          </blockquote>
        ) : null}

        {(beat.stats?.length || beat.rows.length) ? (
          <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
            {beat.stats && beat.stats.length > 0 && (
            <dl className={`grid grid-cols-2 gap-x-4 gap-y-3 ${beat.stats.length === 3 ? "sm:col-span-2 sm:grid-cols-3" : ""}`}>
              {beat.stats.map((stat) => (
              <div key={stat.label}>
                <dt className="font-mono text-label uppercase tracking-wider text-stone">{stat.label}</dt>
                <dd className="mt-1 font-display text-[1.2rem] leading-tight tabular-nums text-ink">{stat.value}</dd>
              </div>
              ))}
            </dl>
            )}

        {beat.rows.length > 0 && (
          <dl className="grid gap-x-5 sm:grid-cols-2">
            {beat.rows.map((row) => (
              <div key={row.k} className="border-t border-ink/10 py-2">
                <dt className="font-mono text-label uppercase tracking-wider text-stone">{row.k}</dt>
                <dd className={`mt-1 text-[0.875rem] leading-relaxed text-ink ${row.mono === false ? "" : "font-mono tabular-nums"}`}>
                  {row.v}
                </dd>
              </div>
            ))}
          </dl>
        )}
          </div>
        ) : null}

        {beat.link && (
          <Link
            href={beat.link.href}
            className="mt-4 inline-flex min-h-11 items-center gap-2 border-b border-brand/30 pr-1 font-mono text-label uppercase tracking-wider text-brand transition-colors hover:border-brand hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            {beat.link.label}
            <span aria-hidden="true">↗</span>
          </Link>
        )}
      </div>
      )}
    </motion.article>
  );
}

/**
 * One bracelet's story, told end to end as a grid of record cards.
 *
 * Every line is a record from this piece's own passport: the artisan's profile,
 * the design's documented meaning, the community, the story unlocks and the
 * sale ledger. If a record is missing its card says so instead of filling the
 * gap. The photographs are documentary, supplied by the site owner, and carry
 * neutral descriptions: they illustrate the craft and place, they are not
 * presented as portraits of the named artisan.
 */
export default function StoryScroll(props: StoryScrollProps) {
  const {
    code,
    designName,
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

  return (
    <Section id="story" labelledBy="story-title" className="overflow-hidden">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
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

        <div className="story-beat-grid-container mt-10">
        <div className="story-beat-grid grid items-stretch gap-6">
          {beats.slice(0, 4).map((beat, i) => (
            <BeatCard key={beat.key} beat={beat} index={i} />
          ))}
        </div>
        </div>
        <div className="mt-6">
          <BeatCard beat={beats[4]} index={0} />
        </div>

        <div className="py-12 sm:py-14">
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
      </Container>
    </Section>
  );
}
