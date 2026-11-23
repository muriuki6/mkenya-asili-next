import type { Metadata } from "next";
import Link from "next/link";
import { globalSearch } from "@/lib/queries/search";
import { cleanQuery } from "@/lib/search-query";
import { Container } from "@/components/ui/Container";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true }
};

// Results depend on the query string and on live stock.
export const dynamic = "force-dynamic";

/**
 * The full results page the header search leads to.
 *
 * Every result links to a page that exists: a piece goes to its own page when
 * one of that design is on sale (otherwise to the shop filtered by its name),
 * and communities, collections and journal entries go to their own pages. An
 * artisan has no page of their own, so a maker leads to the shop filtered to
 * their name. Only public things are searched (see `globalSearch`).
 */
export default async function SearchPage({ searchParams }: { searchParams: { q?: string | string[] } }) {
  const q = cleanQuery(searchParams.q);
  const results = q ? await globalSearch(q, 24) : null;

  const count = results
    ? results.products.length +
      results.artisans.length +
      results.communities.length +
      results.collections.length +
      results.stories.length
    : 0;

  return (
    <Container className="py-12 lg:py-16">
      <header className="mb-8">
        <h1 className="font-display text-3xl lg:text-4xl">Search</h1>
        {q && (
          <p className="mt-2 text-stone" role="status">
            {count === 0 ? "No results" : `${count} result${count === 1 ? "" : "s"}`} for &ldquo;{q}&rdquo;
          </p>
        )}
      </header>

      <form role="search" action="/search" method="get" className="mb-10 flex max-w-2xl gap-2">
        <label htmlFor="search-page-q" className="sr-only">
          Search pieces, makers, communities, collections and stories
        </label>
        <input
          id="search-page-q"
          type="search"
          name="q"
          defaultValue={q}
          maxLength={80}
          placeholder="Search pieces, makers, communities…"
          className="min-h-12 w-full rounded-full border border-ink/20 bg-bone px-5 text-[1rem] text-ink placeholder:text-ink/45 focus:border-ink/50 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex min-h-12 flex-none items-center gap-2 rounded-full bg-brand px-5 text-[0.9375rem] font-medium text-bone transition-colors hover:bg-brand-deep"
        >
          <Icon name="search" size={18} strokeWidth={1.6} />
          Search
        </button>
      </form>

      {results && count === 0 && (
        <p className="max-w-prose leading-relaxed text-stone">
          Nothing matches that yet. Try a community, a design name or a piece code, or{" "}
          <Link href="/shop" className="text-brand underline underline-offset-4">
            browse every piece
          </Link>
          .
        </p>
      )}

      {results && count > 0 && (
        <div className="space-y-10">
          {results.products.length > 0 && (
            <Section title="Pieces">
              {results.products.map((p) => (
                <li key={p.id}>
                  <ResultLink
                    href={p.code ? `/shop/${encodeURIComponent(p.code)}` : `/shop?q=${encodeURIComponent(p.name)}`}
                    label={p.name}
                    meta={`${p.artisanName} · ${p.communityName}${p.code ? "" : " · not in stock right now"}`}
                  />
                </li>
              ))}
            </Section>
          )}

          {results.collections.length > 0 && (
            <Section title="Collections">
              {results.collections.map((c) => (
                <li key={c.id}>
                  <ResultLink href={`/collections/${encodeURIComponent(c.slug)}`} label={c.title} />
                </li>
              ))}
            </Section>
          )}

          {results.artisans.length > 0 && (
            <Section title="Makers">
              {results.artisans.map((a) => (
                <li key={a.id}>
                  <ResultLink href={`/shop?q=${encodeURIComponent(a.name)}`} label={a.name} meta="See their pieces" />
                </li>
              ))}
            </Section>
          )}

          {results.communities.length > 0 && (
            <Section title="Communities">
              {results.communities.map((c) => (
                <li key={c.id}>
                  <ResultLink href={`/communities/${encodeURIComponent(c.slug)}`} label={c.name} />
                </li>
              ))}
            </Section>
          )}

          {results.stories.length > 0 && (
            <Section title="Journal">
              {results.stories.map((s) => (
                <li key={s.id}>
                  <ResultLink href={`/journal/${encodeURIComponent(s.slug)}`} label={s.title} />
                </li>
              ))}
            </Section>
          )}
        </div>
      )}
    </Container>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="font-mono text-[0.75rem] uppercase tracking-wider text-stone">{title}</h2>
      <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">{children}</ul>
    </section>
  );
}

function ResultLink({ href, label, meta }: { href: string; label: string; meta?: string }) {
  return (
    <Link
      href={href}
      className="group flex min-h-14 items-center justify-between gap-4 px-1 py-3 transition-colors hover:bg-ink/[0.03]"
    >
      <span className="min-w-0">
        <span className="block truncate font-display text-[1.125rem] text-ink group-hover:text-brand">{label}</span>
        {meta && <span className="mt-0.5 block truncate text-[0.875rem] text-stone">{meta}</span>}
      </span>
      <Icon name="arrowRight" size={18} className="flex-none text-ink/35 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
