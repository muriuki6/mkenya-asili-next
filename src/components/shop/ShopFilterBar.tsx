/**
 * Shop filters. A plain GET form — no client JavaScript, shareable URLs, and it
 * keeps working if hydration never arrives.
 */
export function ShopFilterBar({
  communities,
  collections,
  categories = [],
  current
}: {
  communities: { slug: string; name: string }[];
  collections: string[];
  categories?: string[];
  current: { search?: string; community?: string; collection?: string; category?: string; sort?: string };
}) {
  const select =
    "min-h-[46px] w-full appearance-none rounded-[3px] border border-ink/20 bg-bone px-3.5 pr-9 text-[0.9375rem] text-ink " +
    "transition-colors duration-150 hover:border-ink/40 focus:border-brand focus:outline-none";

  return (
    <form
      method="get"
      action="/shop"
      role="search"
      className="grid gap-3 border-y border-ink/15 py-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_1fr_auto] lg:gap-4"
    >
      <div className="relative">
        <label htmlFor="search" className="sr-only">
          Search the collection
        </label>
        <input
          id="search"
          type="search"
          name="q"
          defaultValue={current.search}
          placeholder="Search designs, artisans, communities, codes…"
          className="min-h-[46px] w-full rounded-[3px] border border-ink/20 bg-bone px-3.5 pl-9 pr-3 text-[0.9375rem] text-ink placeholder:text-stone transition-colors duration-150 hover:border-ink/40 focus:border-brand focus:outline-none"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone"
        >
          <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="m11 11 4 4" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>

      <div className="relative">
        <label htmlFor="community" className="sr-only">
          Community
        </label>
        <select id="community" name="community" defaultValue={current.community ?? ""} className={select}>
          <option value="">All communities</option>
          {communities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <Caret />
      </div>

      <div className="relative">
        <label htmlFor="collection" className="sr-only">
          Collection
        </label>
        <select id="collection" name="collection" defaultValue={current.collection ?? ""} className={select}>
          <option value="">All collections</option>
          {collections.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <Caret />
      </div>

      {categories.length > 0 && (
        <div className="relative">
          <label htmlFor="category" className="sr-only">
            Category
          </label>
          <select id="category" name="category" defaultValue={current.category ?? ""} className={select}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Caret />
        </div>
      )}

      <div className="relative">
        <label htmlFor="sort" className="sr-only">
          Sort by
        </label>
        <select id="sort" name="sort" defaultValue={current.sort ?? "newest"} className={select}>
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
        <Caret />
      </div>

      <button
        type="submit"
        className="min-h-[46px] rounded-[3px] bg-brand px-6 text-[0.875rem] font-medium text-bone transition-colors hover:bg-brand-deep"
      >
        Apply
      </button>
    </form>
  );
}

function Caret() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 8"
      className="pointer-events-none absolute right-3.5 top-1/2 h-2 w-3 -translate-y-1/2 text-stone"
    >
      <path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="square" />
    </svg>
  );
}
