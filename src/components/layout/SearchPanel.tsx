"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Icon } from "@/components/ui/Icon";
import { lockScroll, trapTab } from "./scroll-lock";
import type { HeaderCollection } from "@/lib/header-data";
import type { Suggestion, SuggestResult } from "@/lib/queries/search";
import { MAX_QUERY_LENGTH, MIN_SUGGEST_LENGTH } from "@/lib/search-query";

type Group = { key: keyof Omit<SuggestResult, "query">; title: string };

const GROUPS: Group[] = [
  { key: "pieces", title: "Pieces" },
  { key: "collections", title: "Collections" },
  { key: "communities", title: "Communities" },
  { key: "stories", title: "Journal" }
];

type Option = Suggestion & { id: string };

/**
 * The header search.
 *
 * A dialog rather than a page: it opens over whatever you are reading, takes
 * focus, shows a few real results as you type, and gets out of the way. On a
 * phone it is the whole screen; from `lg` it is a band at the top of the window
 * with the page dimmed behind it.
 *
 * What it shows comes from `/api/search/suggest`, which returns public fields
 * only. With nothing typed it offers the live collections and categories, so
 * there is never an invented "trending" list. Enter with nothing highlighted, or
 * the last row, goes to the full results page.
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
  categories
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  collections: HeaderCollection[];
  categories: string[];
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

  const term = q.trim();
  const searching = term.length >= MIN_SUGGEST_LENGTH;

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
      for (const [i, s] of result[g.key].entries()) rows.push({ ...s, id: `${uid}-${g.key}-${i}` });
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

  return (
    <div className="fixed inset-0 z-[70]" data-search-root="">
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
          "relative flex h-full flex-col overflow-hidden bg-bone text-ink",
          "lg:h-auto lg:max-h-[85vh] lg:border-b lg:border-ink/10 lg:panel-lift"
        )}
      >
        <form role="search" onSubmit={onSubmit} className="border-b border-ink/10">
          <div className="mx-auto flex w-full max-w-[1280px] items-center gap-2 px-4 py-3 sm:px-6 lg:px-10 lg:py-5">
            <Icon name="search" size={22} strokeWidth={1.5} className="text-ink/55" />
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
              className="min-h-12 min-w-0 flex-1 appearance-none bg-transparent px-1 font-display text-[1.25rem] text-ink placeholder:text-ink/45 focus:outline-none sm:text-[1.5rem] [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="grid h-11 w-11 flex-none place-items-center rounded-full text-ink/65 transition-colors hover:bg-ink/8 hover:text-ink"
              >
                <Icon name="x" size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 flex-none items-center gap-2 rounded-full px-3 font-mono text-[0.75rem] uppercase tracking-wider text-ink/75 transition-colors hover:bg-ink/8 hover:text-ink"
            >
              <span className="max-sm:sr-only">Close</span>
              <Icon name="x" size={18} className="sm:hidden" />
            </button>
          </div>
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
            <p aria-live="polite" className="sr-only">
              {settled ? (total === 0 ? "No quick results. Press Enter to search everything." : `${total} quick results`) : ""}
            </p>

            {!searching && <Browse collections={collections} categories={categories} onNavigate={onClose} />}

            {searching && (
              <div>
                {failed && (
                  <p className="text-[0.9375rem] text-stone">
                    Quick results are unavailable right now.{" "}
                    <Link href={allHref} onClick={onClose} className="text-brand underline underline-offset-4">
                      Search everything for “{term}”
                    </Link>
                  </p>
                )}

                {!failed && loading && options.length === 0 && (
                  <p className="font-mono text-[0.75rem] uppercase tracking-wider text-stone">Searching…</p>
                )}

                {settled && options.length > 0 && total === 0 && (
                  <p className="text-[0.9375rem] leading-relaxed text-stone">
                    Nothing matches “{term}” yet. Try a community, a design name or a piece code.
                  </p>
                )}

                {options.length > 0 && (
                  <ul id={listId} role="listbox" aria-label="Suggestions" className="grid gap-x-10 gap-y-7 lg:grid-cols-2">
                    {GROUPS.map((g) => {
                      const rows = options.filter((o) => o.id.startsWith(`${uid}-${g.key}-`));
                      if (rows.length === 0) return null;
                      return (
                        <li key={g.key} role="presentation">
                          <p className="font-mono text-[0.75rem] uppercase tracking-wider text-stone">{g.title}</p>
                          <ul role="presentation" className="mt-2">
                            {rows.map((o) => (
                              <li key={o.id} role="presentation">
                                <OptionLink option={o} active={o.id === activeId} onGo={onClose} />
                              </li>
                            ))}
                          </ul>
                        </li>
                      );
                    })}
                    <li role="presentation" className="lg:col-span-2">
                      <OptionLink
                        option={options[options.length - 1]}
                        active={options[options.length - 1].id === activeId}
                        onGo={onClose}
                        all
                      />
                    </li>
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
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
  return (
    <Link
      id={option.id}
      href={option.href}
      role="option"
      aria-selected={active}
      onClick={onGo}
      className={clsx(
        "group flex min-h-11 items-center justify-between gap-4 rounded-[3px] px-2 py-2 transition-colors duration-150",
        active ? "bg-ink/[0.06]" : "hover:bg-ink/[0.045]",
        all && "mt-1 border-t border-ink/10 pt-3 font-mono text-[0.75rem] uppercase tracking-wider text-brand"
      )}
    >
      <span className="min-w-0">
        <span className={clsx("block truncate", all ? "" : "text-[1rem] text-ink")}>{option.label}</span>
        {option.meta && <span className="mt-0.5 block truncate text-[0.875rem] text-stone">{option.meta}</span>}
      </span>
      <Icon
        name="arrowRight"
        size={16}
        className={clsx("flex-none text-ink/40 transition-transform duration-200 group-hover:translate-x-0.5", all && "text-brand")}
      />
    </Link>
  );
}

/** What to show before anything is typed: real places to go, nothing invented. */
function Browse({
  collections,
  categories,
  onNavigate
}: {
  collections: HeaderCollection[];
  categories: string[];
  onNavigate: () => void;
}) {
  const link =
    "inline-flex min-h-11 items-center rounded-full border border-ink/15 px-4 text-[0.9375rem] text-ink/85 transition-colors hover:border-ink/40 hover:text-ink";
  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div>
        <p className="font-mono text-[0.75rem] uppercase tracking-wider text-stone">Start here</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/shop" onClick={onNavigate} className={link}>
            Every piece
          </Link>
          <Link href="/shop?sort=newest" onClick={onNavigate} className={link}>
            Newest arrivals
          </Link>
          <Link href="/passports" onClick={onNavigate} className={link}>
            Look up a passport
          </Link>
        </div>
      </div>

      {collections.length > 0 && (
        <div>
          <p className="font-mono text-[0.75rem] uppercase tracking-wider text-stone">Collections</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {collections.map((c) => (
              <Link key={c.slug} href={`/collections/${encodeURIComponent(c.slug)}`} onClick={onNavigate} className={link}>
                {c.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {categories.length > 0 && (
        <div>
          <p className="font-mono text-[0.75rem] uppercase tracking-wider text-stone">Categories</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link key={c} href={`/shop?category=${encodeURIComponent(c)}`} onClick={onNavigate} className={link}>
                {c}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
