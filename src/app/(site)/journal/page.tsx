import { parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listJournalEntries, countPublishedContent } from "@/lib/queries/content";
import type { JournalListItem } from "@/lib/queries/content";
import { getFeaturedStories } from "@/lib/queries/featured";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { BookLine } from "@/components/home/JourneyGlyphs";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = {
  title: "Journal",
  description: "Stories, culture, heritage and the people and places behind the work."
};

const PAGE_SIZE = 10;

/**
 * The public journal.
 *
 * Reads only published entries, and says so plainly when there are none. An
 * empty journal with "coming soon" copy would be indistinguishable from a
 * broken query, and this screen is the main way anyone finds out whether
 * editorial content is working at all.
 *
 * The large card is the story an editor promoted (or, if none is promoted, the
 * newest entry). It is a spotlight, not a removal: every other entry follows in
 * date order beside and below it, so being featured never takes anything out of
 * the chronology.
 */
export default async function JournalPage({
  searchParams
}: {
  searchParams: { kind?: string; page?: string };
}) {
  const kind = searchParams.kind;
  const page = parsePage(searchParams.page);
  const [entries, total, promoted] = await Promise.all([
    listJournalEntries({ kind: kind as never, page, pageSize: PAGE_SIZE }),
    countPublishedContent(),
    page === 1 ? getFeaturedStories(1) : Promise.resolve([])
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // The spotlight: the promoted story on page 1 when it is among this page's
  // entries, otherwise the first entry on the page.
  const promotedStory = promoted[0];
  const spotlight: (JournalListItem & { note?: string | null; promoted?: boolean }) | undefined = promotedStory
    ? {
        id: promotedStory.id,
        slug: promotedStory.slug,
        kind: promotedStory.kind,
        title: promotedStory.title,
        summary: promotedStory.summary,
        author: promotedStory.author,
        publishedAt: promotedStory.publishedAt,
        cover: promotedStory.cover,
        note: promotedStory.note,
        promoted: true
      }
    : entries[0];
  const others = entries.filter((e) => e.id !== spotlight?.id);
  const sideList = others.slice(0, 3);
  const moreList = others.slice(3);

  return (
    <div>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0">
          <header>
            <p className="eyebrow flex items-center gap-4">
              <span aria-hidden="true" className="h-px w-10 flex-none bg-brand/60 max-[379px]:hidden sm:w-16" />
              Our stories
              <span aria-hidden="true" className="h-px w-10 flex-none bg-brand/60 max-[379px]:hidden sm:w-16" />
            </p>
            <h1 className="mt-4 font-display text-[clamp(3rem,2rem+4.2vw,5.25rem)] font-semibold leading-[0.98] tracking-[-0.02em] text-ink">
              Journal
            </h1>
            <p className="lede mt-5 max-w-xl text-ink/80">
              The stories behind the work: the makers, the communities, the places, and what a piece
              carries with it.
            </p>
            {total > 0 && (
              <p className="mt-6 inline-flex max-w-full items-center gap-3 rounded-full border border-brand/40 py-2 pl-4 pr-5 text-[1rem] font-medium leading-tight text-brand-deep">
                <BookLine size={24} className="flex-none" />
                <span className="min-w-0">{total} Published {total === 1 ? "Entry" : "Entries"}</span>
              </p>
            )}
          </header>

          {spotlight && (
            <Link
              href={`/journal/${spotlight.slug}`}
              className="group mt-10 grid grid-cols-1 overflow-hidden rounded-[1.5rem] bg-bone p-2.5 ring-1 ring-brand/10 shadow-[0_22px_44px_-28px_rgb(var(--hair-rgb)/0.5)] transition-[transform,box-shadow] duration-300 ease-editorial hover:-translate-y-0.5 hover:shadow-[0_30px_52px_-26px_rgb(var(--hair-rgb)/0.55)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:grid-cols-[1.2fr_1fr]"
            >
              <Cover cover={spotlight.cover} className="aspect-[4/3] sm:aspect-auto sm:min-h-[17rem]" sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 92vw" priority />
              <div className="flex min-w-0 flex-col p-5 sm:p-7">
                <p>
                  <span className="inline-block max-w-full rounded-full bg-brand px-[14px] py-1.5 font-mono text-label uppercase tracking-wider text-bone">
                    {spotlight.promoted ? "Featured" : "Latest"}
                  </span>
                </p>
                <h2 className="mt-5 [overflow-wrap:anywhere] font-display text-[clamp(1.5rem,1.2rem+0.9vw,1.95rem)] font-semibold leading-[1.12] text-ink">
                  {spotlight.title}
                </h2>
                {spotlight.note && (
                  <p className="mt-2 font-display text-[0.9375rem] italic leading-snug text-brand-deep">{spotlight.note}</p>
                )}
                <p className="mt-4 text-[1rem] leading-relaxed text-stone">{spotlight.summary}</p>
                <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-6">
                  <span className="inline-flex items-center gap-2 font-semibold text-brand-deep underline decoration-brand/40 underline-offset-4 group-hover:decoration-brand">
                    Read More
                    <ChevronRight />
                  </span>
                  {spotlight.publishedAt && <DatePill date={spotlight.publishedAt} />}
                </div>
              </div>
            </Link>
          )}

          <Pagination page={page} totalPages={totalPages} basePath="/journal" searchParams={{ kind }} />
        </div>

        <div className="min-w-0 space-y-4">
          {entries.length === 0 ? (
            <EmptyState
              title="Nothing published yet"
              body="Entries appear here once they are published. There is genuinely nothing live at the moment."
            />
          ) : (
            <>
              {sideList.length > 0 && (
                <ul className="space-y-4">
                  {sideList.map((e) => (
                    <li key={e.id}>
                      <EntryRow entry={e} />
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href="/communities"
                className="group relative flex items-center gap-[16px] overflow-hidden rounded-[1.5rem] bg-gradient-to-br from-brand to-brand-deep p-[18px] text-bone shadow-[0_22px_44px_-26px_rgb(var(--brand-deep-rgb)/0.8)] transition-transform duration-300 ease-editorial hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:gap-[20px] sm:p-[22px]"
              >
                <span aria-hidden="true" className="flex-none text-bone [&>svg]:h-[44px] [&>svg]:w-[44px]">
                  <BookLine />
                </span>
                <span aria-hidden="true" className="h-12 w-px flex-none bg-bone/40" />
                <span className="min-w-0 flex-1">
                  <b className="block font-display text-[1.4rem] font-semibold leading-tight">Explore More Stories</b>
                  <span className="mt-1 block text-[0.9375rem] leading-snug text-bone/85">
                    Discover more about our people, culture and impact.
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="grid h-[44px] w-[44px] flex-none place-items-center rounded-full bg-bone text-brand transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  <ChevronRight />
                </span>
              </Link>
            </>
          )}
        </div>
      </div>

      {moreList.length > 0 && (
        <section aria-labelledby="journal-more" className="mt-14">
          <h2 id="journal-more" className="eyebrow flex items-center gap-4">
            <span aria-hidden="true" className="h-px w-10 flex-none bg-brand/60" />
            More stories
            <span aria-hidden="true" className="h-px flex-1 bg-brand/25" />
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {moreList.map((e) => (
              <li key={e.id}>
                <EntryRow entry={e} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** "culture" -> "Culture", "heritage_story" -> "Heritage story". */
function kindLabel(kind: string) {
  const s = kind.toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function EntryRow({ entry }: { entry: JournalListItem }) {
  return (
    <Link
      href={`/journal/${entry.slug}`}
      className="group flex items-stretch overflow-hidden rounded-[1.5rem] bg-bone ring-1 ring-brand/10 shadow-[0_14px_30px_-22px_rgb(var(--hair-rgb)/0.45)] transition-[transform,box-shadow] duration-300 ease-editorial hover:-translate-y-0.5 hover:shadow-[0_22px_40px_-24px_rgb(var(--hair-rgb)/0.55)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <Cover cover={entry.cover} className="w-[96px] flex-none sm:w-[152px]" sizes="152px" rounded="rounded-l-[1.5rem]" />
      <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-4 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="font-mono text-label font-medium uppercase tracking-wider text-brand-deep">
            {kindLabel(entry.kind)}
          </p>
          <h3 className="mt-1.5 [overflow-wrap:anywhere] font-display text-[1.2rem] font-semibold leading-tight text-ink group-hover:text-brand-deep sm:text-[1.3rem]">
            {entry.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-[0.9375rem] leading-snug text-stone">{entry.summary}</p>
          {entry.publishedAt && (
            <p className="mt-2 font-mono text-label uppercase tracking-wider text-stone">{formatDate(entry.publishedAt)}</p>
          )}
        </div>
        <span aria-hidden="true" className="flex-none text-brand-deep transition-transform duration-200 group-hover:translate-x-0.5">
          <ChevronRight />
        </span>
      </div>
    </Link>
  );
}

/** The listing image, or a plain blush tile with a book mark when there is none. */
function Cover({
  cover,
  className = "",
  sizes,
  rounded = "rounded-[1.1rem]",
  priority = false
}: {
  cover: { url: string; alt: string } | null;
  className?: string;
  sizes: string;
  rounded?: string;
  priority?: boolean;
}) {
  return (
    <div className={`media media-zoom relative overflow-hidden bg-brand-tint/45 ${rounded} ${className}`}>
      {cover ? (
        <Image
          src={cover.url}
          alt={cover.alt}
          width={800}
          height={600}
          unoptimized
          priority={priority}
          sizes={sizes}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 grid place-items-center text-brand-deep/70">
          <BookLine size={40} />
        </div>
      )}
    </div>
  );
}

function DatePill({ date }: { date: Date }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-brand-tint/45 px-4 py-2 text-[0.9375rem] text-ink">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-brand-deep">
        <rect x="3.5" y="5" width="17" height="15.500" rx="2.500" />
        <path d="M3.500 10h17M8 3v4M16 3v4" />
      </svg>
      {formatDate(date)}
    </span>
  );
}

function ChevronRight() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 5 7 7-7 7" />
    </svg>
  );
}
