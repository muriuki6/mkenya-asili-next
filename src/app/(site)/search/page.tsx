import type { Metadata } from "next";
import { globalSearch } from "@/lib/queries/search";
import { Container } from "@/components/ui/Container";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Search | Mkenya Asili"
};

export default async function SearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const results = await globalSearch(searchParams.q || "");

  return (
    <Container className="py-12">
      <header className="mb-8">
        <h1 className="font-display text-3xl">Search</h1>
        {searchParams.q && (
          <p className="mt-2 text-stone">Results for &quot;{searchParams.q}&quot;</p>
        )}
      </header>

      <form className="mb-8">
        <input
          type="text"
          name="q"
          defaultValue={searchParams.q || ""}
          placeholder="Search products, artisans, communities..."
          className="w-full rounded-[3px] border border-ink/20 bg-bone px-4 py-2 text-lg"
        />
      </form>

      {searchParams.q && (
        <div className="space-y-8">
          {results.products.length > 0 && (
            <section>
              <h2 className="font-display text-xl mb-4">Products</h2>
              <ul className="space-y-2">
                {results.products.map((p: any) => (
                  <li key={p.id}>
                    <Link href={`/shop/${p.slug}`} className="text-brand hover:underline">
                      {p.name}
                    </Link>
                    <p className="text-sm text-stone">{p.artisanName} · {p.communityName}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {results.artisans.length > 0 && (
            <section>
              <h2 className="font-display text-xl mb-4">Artisans</h2>
              <ul className="space-y-2">
                {results.artisans.map((a: any) => (
                  <li key={a.id}>{a.name}</li>
                ))}
              </ul>
            </section>
          )}
          {results.communities.length > 0 && (
            <section>
              <h2 className="font-display text-xl mb-4">Communities</h2>
              <ul className="space-y-2">
                {results.communities.map((c: any) => (
                  <li key={c.id}>
                    <Link href={`/communities/${c.slug}`} className="text-brand hover:underline">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Container>
  );
}
