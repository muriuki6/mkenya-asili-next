import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listPublishedContent, countPublishedContent } from "@/lib/queries/content";
import { getFeaturedStories } from "@/lib/queries/featured";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = {
  title: "Journal",
  description: "Stories, culture, heritage and the people and places behind the work."
};

/**
 * The public journal.
 *
 * Reads only published entries, and says so plainly when there are none. An
 * empty journal with "coming soon" copy would be indistinguishable from a
 * broken query, and this screen is the main way anyone finds out whether
 * editorial content is working at all.
 *
 * The band at the top is whatever an editor has promoted. It is a separate
 * section rather than a reordering of the list below it, so an entry that is
 * promoted still appears in date order in the archive — being featured is not a
 * way to remove something from the chronology.
 */
export default async function JournalPage({
  searchParams
}: {
  searchParams: { kind?: string };
}) {
  const kind = searchParams.kind;
  const [entries, total, featured] = await Promise.all([
    listPublishedContent({ kind: kind as never }),
    countPublishedContent(),
    getFeaturedStories(3)
  ]);

  return (
    <div>
      <header className="border-b border-ink/15 pb-10">
        <h1 className="text-display-sm text-ink">Journal</h1>
        <p className="mt-4 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          The stories behind the work: the makers, the communities, the places, and what a piece
          carries with it.
        </p>
        {total > 0 ? (
          <p className="mt-4 font-mono text-label uppercase tracking-wider text-stone">
            {total} published {total === 1 ? "entry" : "entries"}
          </p>
        ) : null}
      </header>

      {featured.length > 0 && (
        <section aria-labelledby="journal-featured" className="mt-12">
          <h2
            id="journal-featured"
            className="font-mono text-label uppercase tracking-wider text-brand-deep"
          >
            Featured
          </h2>
          <ul className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((story) => (
              <li key={story.id}>
                <Link href={`/journal/${story.slug}`} className="group block">
                  {story.cover ? (
                    <div className="media media-zoom relative h-48 overflow-hidden">
                      <Image
                        src={story.cover.url}
                        alt={story.cover.alt}
                        width={800}
                        height={533}
                        unoptimized
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : null}
                  {story.note && (
                    <p className="mt-4 font-display text-[0.9375rem] italic leading-snug text-danger">
                      {story.note}
                    </p>
                  )}
                  <h3 className={`${story.note ? "mt-2" : "mt-4"} font-display text-2xl leading-tight text-ink underline-offset-8 group-hover:underline`}>
                    {story.title}
                  </h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-stone">
                    {story.summary}
                  </p>
                  <p className="mt-3 font-mono text-label uppercase tracking-wider text-stone">
                    {story.author}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {entries.length === 0 ? (
        <div className="mt-12">
          <EmptyState
            title="Nothing published yet"
            body="Entries appear here once they are published. There is genuinely nothing live at the moment."
          />
        </div>
      ) : (
        <ul className="mt-12 border-t border-ink/15">
          {entries.map((e) => (
            <li key={e.id} className="border-b border-ink/15 py-8">
              <Link href={`/journal/${e.slug}`} className="group block max-w-prose">
                <p className="font-mono text-label uppercase tracking-wider text-stone">
                  {e.kind.toLowerCase().replace(/_/g, " ")}
                  {e.publishedAt ? ` · ${formatDate(e.publishedAt)}` : ""}
                </p>
                <h2 className="mt-2 text-title-sm text-ink underline-offset-8 group-hover:underline">
                  {e.title}
                </h2>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-stone">{e.summary}</p>
                <p className="mt-3 font-mono text-label uppercase tracking-wider text-stone">
                  {e.author}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
