import Link from "next/link";
import clsx from "clsx";
import { CategoryMark } from "@/components/shop/ShopGlyphs";

/**
 * The shop's categories as one rounded strip. Every name is a published
 * category, and each is a plain link to the same filtered listing the
 * Category select produces. The active one is marked; choosing it again
 * clears the filter. Other filters (search, community, collection, sort) are kept.
 */
export function CategoryStrip({
  categories,
  current
}: {
  categories: string[];
  current: { search?: string; community?: string; collection?: string; category?: string; sort?: string };
}) {
  if (categories.length === 0) return null;

  const href = (name: string | null) => {
    const p = new URLSearchParams();
    if (current.search) p.set("q", current.search);
    if (current.community) p.set("community", current.community);
    if (current.collection) p.set("collection", current.collection);
    if (current.sort && current.sort !== "newest") p.set("sort", current.sort);
    if (name && current.category !== name) p.set("category", name);
    const qs = p.toString();
    return `/shop${qs ? `?${qs}` : ""}#pieces`;
  };

  const chip =
    "inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border px-5 text-[0.9375rem] font-medium transition-colors duration-200";
  const allHref = href(null);

  return (
    <>
    {/* Phones: one row of chips that scrolls sideways. */}
    <nav aria-label="Shop by category" className="-mx-4 md:hidden">
      <ul className="relative flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <li className="flex-none snap-start">
          <Link
            href={allHref}
            aria-current={!current.category ? "true" : undefined}
            className={clsx(chip, !current.category ? "border-brand bg-brand text-bone shadow-[0_10px_20px_-12px_rgb(var(--brand-deep-rgb)/0.8)]" : "border-ink/15 bg-white text-ink")}
          >
            All
          </Link>
        </li>
        {categories.map((name) => {
          const active = current.category === name;
          return (
            <li key={name} className="flex-none snap-start">
              <Link
                href={href(name)}
                aria-current={active ? "true" : undefined}
                className={clsx(chip, active ? "border-brand bg-brand text-bone shadow-[0_10px_20px_-12px_rgb(var(--brand-deep-rgb)/0.8)]" : "border-ink/15 bg-white text-ink")}
              >
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>

    <nav aria-label="Shop by category" className="max-md:hidden rounded-[1.75rem] bg-white ring-1 ring-brand/10 shadow-[0_26px_56px_-40px_rgb(var(--hair-rgb)/0.5)]">
      <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr">
        {categories.map((name) => {
          const active = current.category === name;
          return (
            <li key={name} className="min-w-0 border-ink/10 lg:border-l lg:first:border-l-0">
              <Link
                href={href(name)}
                aria-current={active ? "true" : undefined}
                className={clsx(
                  "flex min-h-[72px] min-w-0 items-center justify-center gap-3 rounded-[1.75rem] px-3 py-3 text-[1rem] font-medium transition-colors duration-200 sm:px-5",
                  active ? "bg-brand-tint/50 text-brand-deep" : "text-ink hover:bg-brand-tint/30"
                )}
              >
                <span aria-hidden="true" className="flex-none text-brand">
                  <CategoryMark name={name} />
                </span>
                <span className="min-w-0 [overflow-wrap:anywhere] leading-tight">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
    </>
  );
}
