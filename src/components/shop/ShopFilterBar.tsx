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
  current,
  idPrefix = ""
}: {
  communities: { slug: string; name: string }[];
  collections: string[];
  categories?: string[];
  current: { search?: string; community?: string; collection?: string; category?: string; sort?: string };
  /** Keeps element ids unique when the bar is mounted twice (phone bar and desktop toolbar). */
  idPrefix?: string;
}) {
  const [open, setOpen] = useState(false);
  const activeCount = [current.community, current.collection, current.category, current.sort && current.sort !== "newest" ? current.sort : ""].filter(Boolean).length;

  const select =
    "min-h-[50px] w-full appearance-none truncate rounded-full border border-ink/15 bg-white pl-4 pr-9 text-base text-ink md:px-5 md:pr-11 md:text-[0.9375rem] " +
    "transition-colors duration-150 hover:border-ink/35 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15";

  return (
    <form
      method="get"
      action="/shop"
      role="search"
      className="flex flex-wrap items-stretch gap-3 lg:gap-4"
    >
      <div className="relative min-w-0 flex-[1_1_0%] md:flex-[1_1_100%] lg:flex-[2_1_18rem]">
        <label htmlFor={`${idPrefix}search`} className="sr-only">
          Search the collection
        </label>
        <input
          id={`${idPrefix}search`}
          type="search"
          name="q"
          defaultValue={current.search}
          placeholder="Search designs, artisans, communities, codes…"
          className="min-h-[50px] w-full text-ellipsis rounded-full border border-ink/15 bg-white px-5 pl-12 pr-4 text-base text-ink placeholder:text-stone transition-colors duration-150 hover:border-ink/35 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 sm:text-[0.9375rem]"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink"
        >
          <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="m11 11 4 4" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={`${idPrefix}shop-filter-fields`}
        className={clsx(
          "relative grid h-[50px] w-[50px] flex-none place-items-center rounded-full border text-ink transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 md:hidden",
          open || activeCount > 0 ? "border-brand bg-brand-tint/50 text-brand-deep" : "border-ink/15 bg-white hover:border-ink/35"
        )}
      >
        <span className="sr-only">Filters{activeCount > 0 ? `, ${activeCount} applied` : ""}</span>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="8" cy="17" r="2" />
        </svg>
        {activeCount > 0 && (
          <span aria-hidden="true" className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 font-mono text-xs font-medium leading-none text-bone">
            {activeCount}
          </span>
        )}
      </button>

      <div
        id={`${idPrefix}shop-filter-fields`}
        className={clsx("grid w-full grid-cols-1 gap-2.5 min-[380px]:grid-cols-2 md:contents", !open && "hidden")}
      >
        <div className="relative min-w-0 md:flex-[1_1_11rem]">
          <label htmlFor={`${idPrefix}community`} className="sr-only">
            Community
          </label>
          <select id={`${idPrefix}community`} name="community" defaultValue={current.community ?? ""} className={select}>
            <option value="">All communities</option>
            {communities.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <Caret />
        </div>

        <div className="relative min-w-0 md:flex-[1_1_11rem]">
          <label htmlFor={`${idPrefix}collection`} className="sr-only">
            Collection
          </label>
          <select id={`${idPrefix}collection`} name="collection" defaultValue={current.collection ?? ""} className={select}>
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
          <div className="relative min-w-0 md:flex-[1_1_11rem]">
            <label htmlFor={`${idPrefix}category`} className="sr-only">
              Category
            </label>
            <select id={`${idPrefix}category`} name="category" defaultValue={current.category ?? ""} className={select}>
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

        <div className="relative min-w-0 md:flex-[1_1_11rem]">
          <label htmlFor={`${idPrefix}sort`} className="sr-only">
            Sort by
          </label>
          <select id={`${idPrefix}sort`} name="sort" defaultValue={current.sort ?? "newest"} className={select}>
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
          <Caret />
        </div>

        <button
          type="submit"
          className="col-span-full min-h-[50px] rounded-full bg-brand px-8 text-[0.9375rem] font-medium text-bone shadow-[0_12px_24px_-14px_rgb(var(--brand-deep-rgb)/0.8)] transition-colors hover:bg-brand-deep md:flex-none"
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
      className="pointer-events-none absolute right-3.5 top-1/2 h-2 w-3 -translate-y-1/2 text-stone md:right-5"
    >
      <path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="square" />
    </svg>
  );
}
