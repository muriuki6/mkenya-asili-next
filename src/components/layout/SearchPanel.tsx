"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Icon } from "@/components/ui/Icon";
import { AIcon } from "@/components/account/AccountBits";
import { ProductImage } from "@/components/ui/ProductImage";
import { Swatch } from "@/components/ui/Swatch";
import { ShopAddToCart } from "@/components/shop/ShopAddToCart";
import { formatKes, formatUSD, usdToKes } from "@/lib/money";
import { lockScroll, trapTab } from "./scroll-lock";
import type { HeaderCollection, HeaderPopular } from "@/lib/header-data";
import type { Suggestion, SuggestResult } from "@/lib/queries/search";
import { MAX_QUERY_LENGTH, MIN_SUGGEST_LENGTH } from "@/lib/search-query";

type Group = { key: keyof Omit<SuggestResult, "query">; title: string };

const GROUPS: Group[] = [
  { key: "pieces", title: "Pieces" },
  { key: "collections", title: "Collections" },
  { key: "communities", title: "Communities" },
  { key: "stories", title: "Journal" }
];

type Option = Suggestion & { id: string; group?: string };

/** Layout effect in the browser, plain effect while rendering on the server. */
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * The header search.
 *
 * A dialog rather than a page: it opens over whatever you are reading, takes
 * focus, shows a few real results as you type, and gets out of the way. On a
 * phone it is the whole screen. From `lg` the header stays in view and the page
 * is dimmed below it: a rounded search field, and under it one card with the
 * suggestions on the left and the popular products on the right.
 *
 * The suggestions come from `/api/search/suggest`, which returns public fields
 * only. With nothing typed they are the live collections and categories. The
 * products on the right are the shop's own: the best-badged pieces when its
 * records support that, otherwise the newest, under the heading that says which
 * (see `getHeaderData`). Nothing is a hand-written "trending" list. Enter with
 * nothing highlighted, or the last suggestion, goes to the full results page.
 *
 * It follows the combobox pattern: the input owns focus, the highlighted row is
 * announced through `aria-activedescendant`, and the result count is spoken
 * through a polite live region.
 */
export function SearchPanel({
  id,
  open,
  onClose,
  collections,
  categories,
  popular
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  collections: HeaderCollection[];
  categories: string[];
  popular: HeaderPopular;
}) {
  const router = useRouter();
  const uid = useId();
  const listId = `${uid}-list`;
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [q, setQ] = useState("");
  const [result, setResult] = useState<SuggestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  // Where the header ends, so that from `lg` the dimmed page starts below it.
  const [topPx, setTopPx] = useState(0);

  const term = q.trim();
  const searching = term.length >= MIN_SUGGEST_LENGTH;

  useIsoLayoutEffect(() => {
    if (!open) return;
    const bar = document.querySelector<HTMLElement>("[data-site-header]");
    setTopPx(bar ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) : 0);
  }, [open]);

  // Scroll lock, focus, Escape and the Tab trap, for as long as it is open.
  useEffect(() => {
    if (!open) return;
    const unlock = lockScroll();
    const raf = requestAnimationFrame(() => inputRef.current?.focus());

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      trapTab(e, dialogRef.current);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [open, onClose]);

  // Start fresh each time it opens.
  useEffect(() => {
    if (open) return;
    setQ("");
    setResult(null);
    setLoading(false);
    setFailed(false);
    setActive(-1);
  }, [open]);

  // Suggestions: wait 200ms after the last keystroke, drop answers to old queries.
  useEffect(() => {
    if (!open) return;
    if (!searching) {
      setResult(null);
      setLoading(false);
      setFailed(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as SuggestResult;
        setResult(data);
        setFailed(false);
        setActive(-1);
      } catch (err) {
        if ((err as { name?: string }).name === "AbortError") return;
        setResult(null);
        setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => {
      window.clearTimeout(t);
      controller.abort();
    };
  }, [term, searching, open]);

  const allHref = `/search?q=${encodeURIComponent(term)}`;

  // The rows the arrow keys move through: every suggestion, then "see all".
  const options: Option[] = useMemo(() => {
    if (!searching || !result || result.query !== term) return [];
    const rows: Option[] = [];
    for (const g of GROUPS) {
      for (const [i, s] of result[g.key].entries()) rows.push({ ...s, id: `${uid}-${g.key}-${i}`, group: g.title });
    }
    rows.push({ label: `See all results for “${term}”`, href: allHref, id: `${uid}-all` });
    return rows;
  }, [result, term, searching, uid, allHref]);

  const total = options.length > 0 ? options.length - 1 : 0;
  const settled = searching && result?.query === term && !loading;

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router]
  );

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (options.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? options.length - 1 : a - 1));
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (active >= 0 && options[active]) return go(options[active].href);
    if (term) go(allHref);
  }

  if (!open) return null;

  const activeId = active >= 0 ? options[active]?.id : undefined;
  const suggestions = options.slice(0, -1);
  const seeAll = options.length > 0 ? options[options.length - 1] : null;
  const moreHref = term ? allHref : "/shop";

  return (
    <div
      className="fixed inset-0 z-[70] lg:top-[var(--search-top)]"
      style={{ ["--search-top" as string]: `${topPx}px` }}
      data-search-root=""
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/55 backdrop-blur-[2px]"
      />

      <div
        id={id}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search the collection"
        className={clsx(
          "relative flex h-full flex-col overflow-hidden bg-white text-ink",
          "lg:mx-auto lg:h-auto lg:max-h-[calc(100vh-var(--search-top)-1.5rem)] lg:max-w-[64rem] lg:bg-transparent lg:px-6 lg:pt-4"
        )}
      >
        <form
          role="search"
          onSubmit={onSubmit}
          className="border-b border-ink/10 lg:flex-none lg:rounded-full lg:border-[2px] lg:border-brand lg:bg-white lg:shadow-[0_0_0_6px_rgb(255_255_255),0_24px_48px_-24px_rgb(0_0_0/0.55)]"
        >
          <div className="flex w-full items-center gap-2 px-4 py-3 sm:px-6 lg:px-5 lg:py-1.5">
            <Icon name="search" size={22} strokeWidth={1.7} className="flex-none text-ink" />
            <input
              ref={inputRef}
              type="search"
              name="q"
              value={q}
              onChange={(e) => setQ(e.target.value.slice(0, MAX_QUERY_LENGTH))}
              onKeyDown={onInputKeyDown}
              role="combobox"
              aria-expanded={options.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeId}
              aria-label="Search pieces, communities, collections and stories"
              placeholder="Search pieces, communities, collections…"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="search"
              maxLength={MAX_QUERY_LENGTH}
              className="min-h-12 min-w-0 flex-1 appearance-none bg-transparent px-1 text-[1.125rem] text-ink placeholder:text-ink/45 focus:outline-none sm:text-[1.25rem] [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="grid h-11 w-11 flex-none place-items-center rounded-full text-ink/70 transition-colors hover:bg-ink/8 hover:text-ink"
              >
                <Icon name="x" size={20} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search"
              className="grid h-11 w-11 flex-none place-items-center rounded-full text-ink/70 transition-colors hover:bg-ink/8 hover:text-ink max-lg:bg-ink/[0.05]"
            >
              <Icon name="x" size={20} className={q ? "lg:hidden" : undefined} />
              {q && <span aria-hidden="true" className="hidden font-mono text-[0.6875rem] uppercase tracking-wider lg:block">Esc</span>}
            </button>
          </div>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain lg:mt-2 lg:rounded-[1.5rem] lg:bg-white lg:shadow-[0_30px_70px_-30px_rgb(0_0_0/0.6)]">
          <p aria-live="polite" className="sr-only">
            {settled ? (total === 0 ? "No quick results. Press Enter to search everything." : `${total} quick results`) : ""}
          </p>

          <div
            className={clsx(
              "grid gap-x-6 gap-y-6 px-4 py-5 sm:px-6 lg:gap-x-0 lg:p-5",
              popular.items.length > 0 ? "lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]" : "lg:grid-cols-1"
            )}
          >
            {/* ── Suggestions ── */}
            <section aria-label="Search suggestions" className="min-w-0 lg:pr-6">
              <SectionTitle icon="search">Search Suggestions</SectionTitle>

              {!searching && (
                <Browse collections={collections} categories={categories} onNavigate={onClose} />
              )}

              {searching && (
                <div className="mt-2">
                  {failed && (
                    <p className="py-3 text-[0.9375rem] text-stone">
                      Quick results are unavailable right now.{" "}
                      <Link href={allHref} onClick={onClose} className="text-brand underline underline-offset-4">
                        Search everything for “{term}”
                      </Link>
                    </p>
                  )}

                  {!failed && loading && options.length === 0 && (
                    <p className="py-3 font-mono text-[0.75rem] uppercase tracking-wider text-stone">Searching…</p>
                  )}

                  {settled && options.length > 0 && total === 0 && (
                    <p className="py-3 text-[0.9375rem] leading-relaxed text-stone">
                      Nothing matches “{term}” yet. Try a community, a design name or a piece code.
                    </p>
                  )}

                  {options.length > 0 && (
                    <ul id={listId} role="listbox" aria-label="Suggestions">
                      {suggestions.map((o) => (
                        <li key={o.id} role="presentation">
                          <OptionLink option={o} active={o.id === activeId} onGo={onClose} />
                        </li>
                      ))}
                      {seeAll && (
                        <li role="presentation" className="mt-3">
                          <OptionLink option={seeAll} active={seeAll.id === activeId} onGo={onClose} all />
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              )}

              {!searching && (
                <Link
                  href="/shop"
                  onClick={onClose}
                  className="mt-3 flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full bg-brand-tint/60 px-5 text-[0.9375rem] font-semibold text-brand-deep transition-colors hover:bg-brand-tint"
                >
                  See all results
                  <AIcon name="chevron" size={16} />
                </Link>
              )}
            </section>

            {/* ── Popular products ── */}
            {popular.items.length > 0 && (
              <section
                aria-label={popular.heading}
                className="min-w-0 border-t border-ink/10 pt-6 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0"
              >
                <SectionTitle icon="bag">{popular.heading}</SectionTitle>
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {popular.items.map((p) => (
                    <li
                      key={p.id}
                      className="flex min-w-0 flex-col rounded-2xl bg-white p-1.5 ring-1 ring-ink/[0.07] shadow-[0_14px_30px_-22px_rgb(var(--hair-rgb)/0.5)] max-sm:last:odd:col-span-2"
                    >
                      <Link href={`/shop/${encodeURIComponent(p.code)}`} onClick={onClose} className="group block min-w-0">
                        {p.imageId ? (
                          <ProductImage
                            imageId={p.imageId}
                            alt=""
                            placeholderSize="sm"
                            size="thumb"
                            className="aspect-[4/3] w-full rounded-xl"
                            imgClassName="h-full w-full object-cover"
                          />
                        ) : (
                          // No photograph uploaded yet: the piece's own colourway, as everywhere else on the site.
                          <span className="grid aspect-[4/3] w-full place-items-center rounded-xl bg-bone-dim">
                            <Swatch colors={p.designColors} size={72} beads={20} label={`Colourway of ${p.designName}`} />
                          </span>
                        )}
                        <span className="mt-2 line-clamp-2 block min-h-[2.4em] px-1.5 text-[0.875rem] font-medium leading-[1.2] text-ink [overflow-wrap:anywhere] group-hover:text-brand">
                          {p.designName}
                          <span className="sr-only">, item {p.code}</span>
                        </span>
                        <span className="mt-1 block px-1.5 text-[1.0625rem] font-bold tabular-nums leading-tight text-ink">
                          {formatKes(usdToKes(p.priceUSD))}
                        </span>
                        <span className="block px-1.5 text-[0.75rem] tabular-nums text-stone">{formatUSD(p.priceUSD)}</span>
                      </Link>
                      <div className="mt-2 flex px-1 pb-1">
                        <ShopAddToCart braceletId={p.id} name={p.designName} />
                      </div>
                    </li>
                  ))}
                </ul>

                <Link
                  href={moreHref}
                  onClick={onClose}
                  className="mt-4 flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl bg-brand-tint/60 px-4 text-center text-[0.9375rem] font-medium text-brand-deep transition-colors hover:bg-brand-tint"
                >
                  <AIcon name="tag" size={18} className="flex-none text-brand" />
                  <span className="min-w-0">Search for more products and collections</span>
                  <AIcon name="chevron" size={16} className="flex-none" />
                </Link>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ icon, children }: { icon: "search" | "bag"; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="flex items-center gap-2.5 font-display text-[1.1875rem] font-semibold leading-tight text-ink">
        <AIcon name={icon} size={22} className="flex-none text-brand" />
        {children}
      </h2>
      <span aria-hidden="true" className="mt-2 block h-px w-full max-w-[13rem] bg-gradient-to-r from-brand/70 via-brand/25 to-transparent" />
    </div>
  );
}

function OptionLink({
  option,
  active,
  onGo,
  all
}: {
  option: Option;
  active: boolean;
  onGo: () => void;
  all?: boolean;
}) {
  if (all) {
    return (
      <Link
        id={option.id}
        href={option.href}
        role="option"
        aria-selected={active}
        onClick={onGo}
        className={clsx(
          "flex min-h-[2.75rem] items-center justify-center gap-2 rounded-full px-5 text-[0.9375rem] font-semibold text-brand-deep transition-colors",
          active ? "bg-brand-tint" : "bg-brand-tint/60 hover:bg-brand-tint"
        )}
      >
        <span className="min-w-0 truncate">{option.label}</span>
        <AIcon name="chevron" size={16} className="flex-none" />
      </Link>
    );
  }
  return (
    <Link
      id={option.id}
      href={option.href}
      role="option"
      aria-selected={active}
      onClick={onGo}
      className={clsx(
        "group flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors duration-150",
        active ? "bg-brand-tint/50" : "hover:bg-brand-tint/35"
      )}
    >
      <AIcon name="search" size={18} className="flex-none text-ink/55" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[1rem] text-ink group-hover:text-brand">{option.label}</span>
        <span className="mt-px block truncate text-[0.8125rem] text-stone">{option.meta ?? option.group}</span>
      </span>
    </Link>
  );
}

/**
 * What to show before anything is typed: real places to go, nothing invented.
 * The shop's own collections and categories, one row each, up to eight.
 */
function Browse({
  collections,
  categories,
  onNavigate
}: {
  collections: HeaderCollection[];
  categories: string[];
  onNavigate: () => void;
}) {
  const rows = [
    { key: "all", label: "Every piece", hint: "The whole collection", href: "/shop" },
    { key: "new", label: "Newest arrivals", hint: "Most recently added", href: "/shop?sort=newest" },
    ...collections.map((c) => ({
      key: `c-${c.slug}`,
      label: c.label,
      hint: "Collection",
      href: `/collections/${encodeURIComponent(c.slug)}`
    })),
    ...categories.map((c) => ({
      key: `k-${c}`,
      label: c,
      hint: "Category",
      href: `/shop?category=${encodeURIComponent(c)}`
    }))
  ].slice(0, 8);

  return (
    <ul className="mt-2">
      {rows.map((r) => (
        <li key={r.key}>
          <Link
            href={r.href}
            onClick={onNavigate}
            className="group flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors duration-150 hover:bg-brand-tint/35"
          >
            <AIcon name="search" size={18} className="flex-none text-ink/55" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[1rem] text-ink group-hover:text-brand">{r.label}</span>
              <span className="mt-px block truncate text-[0.8125rem] text-stone">{r.hint}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
