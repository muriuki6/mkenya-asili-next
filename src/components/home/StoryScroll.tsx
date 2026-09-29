"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useInView,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue
} from "framer-motion";
import { Container, Section } from "@/components/ui/Container";
import { DataRow } from "@/components/ui/Stat";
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

/** One photograph in the stack, faded by how far the scroll has travelled. */
function BeatImage({
  photo,
  index,
  count,
  progress,
  className
}: {
  photo: BeatPhoto;
  index: number;
  count: number;
  progress: MotionValue<number>;
  className?: string;
}) {
  const from = index / count;
  const to = (index + 1) / count;
  // Hold at full strength for this beat's slice of the scroll, then hand over.
  const opacity = useTransform(progress, [from - 0.06, from, to, to + 0.06], [0, 1, 1, 0]);
  const scale = useTransform(progress, [from, to], [1.06, 1.015]);

  return (
    <motion.figure style={{ opacity, scale }} className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={index === 0 ? "eager" : "lazy"}
        decoding="async"
        className="h-full w-full object-cover"
      />
      <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 text-[0.6875rem] leading-snug text-bone/70">
        <span className="max-w-[22ch]">{photo.place}</span>
        <span className="shrink-0 text-bone/45">
          {photo.author} · {photo.license}
        </span>
      </figcaption>
    </motion.figure>
  );
}

/** A beat, revealed as it comes into the reading position. */
function BeatBlock({ beat, n }: { beat: Beat; n: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35, margin: "0px 0px -12% 0px" });

  return (
    <div
      ref={ref}
      className="flex min-h-[78vh] items-center py-10 lg:min-h-[86vh] lg:py-16"
      id={`story-${beat.key}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        animate={inView ? { opacity: 1, y: 0 } : { opacity: 0.24, y: 26 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="w-full"
      >
        <p className="font-mono text-label uppercase tracking-wider text-stone-faint">
          {String(n).padStart(2, "0")} — {beat.label}
        </p>
        <h3 className="mt-4 max-w-xl text-title-sm text-balance text-ink">{beat.title}</h3>
        <p className="mt-5 max-w-xl text-lead text-stone">{beat.body}</p>

        {beat.swatches ? <Swatches colors={beat.swatches} /> : null}

        {beat.note ? (
          <p className="mt-7 max-w-xl border-l-2 border-ochre/60 pl-5 font-display text-title-sm text-ink">
            {beat.note}
          </p>
        ) : null}

        {beat.rows.length > 0 && (
          <dl className="mt-9 max-w-xl">
            {beat.rows.map((r) => (
              <DataRow key={r.k} k={r.k} v={r.v} mono={r.mono} />
            ))}
          </dl>
        )}

        {beat.link && (
          <Link
            href={beat.link.href}
            className="mt-8 inline-flex items-center gap-2.5 font-mono text-label uppercase tracking-wider text-moss transition-colors hover:text-ink"
          >
            <span aria-hidden="true" className="h-px w-8 bg-moss/50" />
            {beat.link.label}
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

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const next = Math.min(photos.length - 1, Math.floor(v * photos.length + 0.0001));
    setActive((prev) => (prev === next ? prev : next));
  });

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
            { k: "From", v: artisan.origin, mono: false },
            { k: "Years active", v: artisan.yearsActive },
            { k: "Pieces made", v: artisan.piecesMade },
            { k: "Countries reached", v: artisan.countriesReached }
          ]
        : [],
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
      rows: [
        { k: "Stories captured", v: storyCount },
        { k: "Places recorded", v: journeyCount }
      ],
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
      rows:
        ledger.length > 0
          ? BUCKET_ORDER.filter((b) => ledger.some((l) => l.bucket === b)).map((b) => ({
              k: BUCKET_LABEL[b] ?? b,
              v: formatUSD(ledger.find((l) => l.bucket === b)?.totalUSD ?? 0)
            }))
          : [{ k: "Ledger entries", v: 0, mono: true }],
      link: { href: "/impact", label: "See the whole ledger" }
    }
  ];

  return (
    <Section id="story" labelledBy="story-title" className="overflow-hidden">
      <Container>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16 xl:gap-24">
          <div className="lg:col-span-2">
            <p className="eyebrow flex items-center gap-3">
              <span aria-hidden="true" className="h-px w-8 bg-moss/40" />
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

        <div ref={ref} className="mt-10 grid gap-10 lg:mt-0 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16 xl:gap-24">
          {/* The sticky rail: one photograph per beat, and a strand that fills
              as the story is read. */}
          <div className="hidden lg:block">
            <div className="sticky top-28">
              <div className="relative aspect-[4/5] overflow-hidden bg-bone-deep">
                {photos.map((p, i) => (
                  <BeatImage
                    key={`${p.src}-${i}`}
                    photo={p}
                    index={i}
                    count={photos.length}
                    progress={scrollYProgress}
                    className="absolute inset-0"
                  />
                ))}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-ink/10" />
              </div>

              <div className="mt-6 flex items-center gap-4">
                <div aria-hidden="true" className="relative h-px flex-1 bg-ink/12">
                  <motion.div style={{ width: railFill }} className="absolute inset-y-0 left-0 bg-ochre" />
                </div>
                <p className="shrink-0 font-mono text-label uppercase tracking-wider text-moss">
                  {String(active + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
                  <span className="sr-only"> — {beats[active]?.label}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Narrow screens: one plate, no cross-fade, the beats read straight
              down the page. */}
          <div className="lg:hidden">
            <div className="relative aspect-[16/11] overflow-hidden bg-bone-deep">
              {photos[0] ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photos[0].src}
                    alt={photos[0].alt}
                    width={photos[0].width}
                    height={photos[0].height}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <p className="absolute inset-x-0 bottom-0 p-4 text-[0.6875rem] text-bone/70">
                    {photos[0].place} · {photos[0].author}
                  </p>
                </>
              ) : null}
            </div>
          </div>

          <div>
            {beats.map((b, i) => (
              <BeatBlock key={b.key} beat={b} n={i + 1} />
            ))}

            <div className="border-t border-ink/12 py-14">
              <p className="max-w-lg text-lead text-ink">
                Every piece in the collection is documented the same way, and every one of them
                shows the same six answers.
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
        </div>
      </Container>
    </Section>
  );
}
