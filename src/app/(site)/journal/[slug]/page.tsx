import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedContent, getRelatedContent } from "@/lib/queries/content";
import { formatDate } from "@/lib/money";

/**
 * One published entry.
 *
 * `generateMetadata` calls the same query the page does, so the title in a
 * search result and the heading on the page cannot disagree. A draft, an
 * archived entry and an address that never existed all return `null` from the
 * same function and are all a 404 — the public must not be able to tell an
 * unpublished entry from a missing one, because that difference is what tells an
 * editor which addresses are in use.
 */
export async function generateMetadata({
  params
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const entry = await getPublishedContent(params.slug);
  if (!entry) return { title: "Not found" };

  return {
    title: entry.seoTitle?.trim() || entry.title,
    description: entry.seoDescription?.trim() || entry.summary,
    alternates: entry.seoCanonical?.trim() ? { canonical: entry.seoCanonical.trim() } : undefined
  };
}

export default async function JournalEntryPage({ params }: { params: { slug: string } }) {
  const entry = await getPublishedContent(params.slug);
  if (!entry) notFound();

  const related = await getRelatedContent(entry.author, entry.id);

  return (
    <article className="max-w-prose">
      <Link
        href="/journal"
        className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
      >
        &larr; Journal
      </Link>

      <header className="mt-6 border-b border-ink/15 pb-8">
        <p className="font-mono text-label uppercase tracking-wider text-stone">
          {entry.kind.toLowerCase().replace(/_/g, " ")}
          {entry.publishedAt ? ` · ${formatDate(entry.publishedAt)}` : ""}
        </p>
        <h1 className="mt-3 text-display-sm text-ink">{entry.title}</h1>
        <p className="mt-4 text-[1.0625rem] leading-relaxed text-stone">{entry.summary}</p>
        <p className="mt-4 font-mono text-label uppercase tracking-wider text-stone">
          {entry.author}
        </p>
      </header>

      <div className="mt-10 space-y-5 text-[1.0625rem] leading-[1.75] text-ink">
        {entry.body.split(/\n{2,}/).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      {related.length > 0 ? (
        <section className="mt-16 border-t border-ink/15 pt-8">
          <h2 className="font-mono text-label uppercase tracking-wider text-stone">
            More from {entry.author}
          </h2>
          <ul className="mt-4">
            {related.map((r) => (
              <li key={r.id} className="border-b border-ink/10 py-4 last:border-b-0">
                <Link href={`/journal/${r.slug}`} className="text-ink underline-offset-4 hover:underline">
                  {r.title}
                </Link>
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-stone">{r.summary}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
