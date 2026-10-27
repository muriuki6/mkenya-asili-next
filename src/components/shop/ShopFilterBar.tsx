"use client";

import { useState } from "react";
import clsx from "clsx";

/**
 * Shop filters. A plain GET form — no client JavaScript is needed to filter,
 * share a URL or submit it, and it keeps working if hydration never arrives.
 *
 * On a phone the four selects would otherwise push the first product 330px
 * down the page, so they sit behind one disclosure. Search stays visible, the
 * disclosure is a real button that reports its state, and from `md` the
 * wrapper becomes `contents` so the fields join the form's single grid row
 * without a second copy of every control.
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
  const [open, setOpen] = useState(false);
  const activeCount = [current.community, current.collection, current.category, current.sort && current.sort !== "newest" ? current.sort : ""].filter(Boolean).length;

  const select =
    "min-h-[46px] w-full appearance-none rounded-[3px] border border-ink/20 bg-bone px-3.5 pr-9 text-base text-ink sm:text-[0.9375rem] " +
    "transition-colors duration-150 hover:border-ink/40 focus:border-brand focus:outline-none";

  return (
    <form
      method="get"
      action="/shop"
      role="search"
      className="grid gap-3 border-y border-ink/15 py-6 md:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_1fr_auto] lg:gap-4"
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
          className="min-h-[46px] w-full rounded-[3px] border border-ink/20 bg-bone px-3.5 pl-9 pr-3 text-base text-ink placeholder:text-stone transition-colors duration-150 hover:border-ink/40 focus:border-brand focus:outline-none sm:text-[0.9375rem]"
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

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="shop-filter-fields"
        className="flex min-h-[46px] items-center justify-between rounded-[3px] border border-ink/20 bg-bone px-3.5 text-left text-base text-ink transition-colors hover:border-ink/40 focus:border-brand focus:outline-none md:hidden"
      >
        <span>
          Filters
          {activeCount > 0 && (
            <span className="ml-2 inline-grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 font-mono text-xs font-medium leading-none text-bone">
              {activeCount}
            </span>
          )}
        </span>
        <svg aria-hidden="true" viewBox="0 0 12 8" className={clsx("h-2 w-3 transition-transform", open && "rotate-180")}>
          <path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="square" />
        </svg>
      </button>

      <div
        id="shop-filter-fields"
        className={clsx("grid gap-3 md:contents", !open && "hidden")}
      >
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
      </div>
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
