"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { CategoryMark } from "@/components/shop/ShopGlyphs";
import { ShopFilterBar } from "@/components/shop/ShopFilterBar";

type Current = { search?: string; community?: string; collection?: string; category?: string; sort?: string };

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name_asc", label: "Name: A to Z" }
];

/**
 * The desktop (md and up) browsing row of /shop: the published categories as
 * chips, "Sort by" on the right, and one "Search & filters" chip that opens the
 * full search / community / collection form underneath. Every control is the
 * same filter the phone's bar offers, built on the same URL parameters:
 * chips are plain links, the sort select navigates, the form is a GET form.
 */
export function ShopToolbar({
  categories,
  communities,
  collections,
  current
}: {
  categories: string[];
  communities: { slug: string; name: string }[];
  collections: string[];
  current: Current;
}) {
  const router = useRouter();
  const extra = [current.search, current.community, current.collection].filter(Boolean).length;
  const [open, setOpen] = useState(extra > 0);

  /** The listing URL for a category and a sort, keeping search, community and collection. */
  const build = (category: string | undefined, sort: string | undefined) => {
    const p = new URLSearchParams();
    if (current.search) p.set("q", current.search);
    if (current.community) p.set("community", current.community);
    if (current.collection) p.set("collection", current.collection);
    if (sort && sort !== "newest") p.set("sort", sort);
    if (category) p.set("category", category);
    const qs = p.toString();
    return `/shop${qs ? `?${qs}` : ""}#pieces`;
  };
  // Choosing the active category again clears it, as the phone's chips do.
  const href = (category: string | null) => build(category && current.category !== category ? category : undefined, current.sort);

  const chip =
    "inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-5 text-[0.9375rem] font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
  const on = "bg-brand text-bone shadow-[0_12px_22px_-12px_rgb(var(--brand-deep-rgb)/0.85)]";
  const off = "bg-white text-ink ring-1 ring-ink/12 hover:ring-brand/40";

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <nav aria-label="Shop by category">
          <ul className="flex flex-wrap items-center gap-2.5">
            <li>
              <Link href={href(null)} aria-current={!current.category ? "true" : undefined} className={clsx(chip, !current.category ? on : off)}>
                All
              </Link>
            </li>
            {categories.map((name) => {
              const active = current.category === name;
              return (
                <li key={name}>
                  <Link href={href(name)} aria-current={active ? "true" : undefined} className={clsx(chip, active ? on : off)}>
                    <span aria-hidden="true" className={active ? "text-bone" : "text-ink"}>
                      <CategoryMark name={name} size={20} />
                    </span>
                    {name}
                  </Link>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-controls="shop-desktop-filters"
                className={clsx(chip, open || extra > 0 ? "bg-brand-tint/50 text-brand-deep ring-1 ring-brand/30" : off)}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
                  <circle cx="16" cy="7" r="2" />
                  <circle cx="8" cy="17" r="2" />
                </svg>
                Search &amp; filters{extra > 0 ? ` (${extra})` : ""}
                <svg aria-hidden="true" viewBox="0 0 12 8" className={clsx("h-2 w-3 transition-transform", open && "rotate-180")}>
                  <path d="M1 1.500 6 6.500 11 1.500" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <label htmlFor="shop-sort-desktop" className="text-[0.9375rem] text-stone">
            Sort by:
          </label>
          <div className="relative">
            <select
              id="shop-sort-desktop"
              value={current.sort ?? "newest"}
              onChange={(e) => router.push(build(current.category, e.target.value))}
              className="min-h-[44px] appearance-none rounded-full border border-ink/15 bg-white pl-5 pr-11 text-[0.9375rem] text-ink transition-colors hover:border-ink/35 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <svg aria-hidden="true" viewBox="0 0 12 8" className="pointer-events-none absolute right-4 top-1/2 h-2 w-3 -translate-y-1/2 text-stone">
              <path d="M1 1.500 6 6.500 11 1.500" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      </div>

      {open && (
        <div id="shop-desktop-filters" className="mt-4">
          <ShopFilterBar idPrefix="d-" communities={communities} collections={collections} categories={categories} current={current} />
        </div>
      )}
    </div>
  );
}
