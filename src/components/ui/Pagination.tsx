import Link from "next/link";
import clsx from "clsx";

/** Server-rendered, no JS needed — filters and pages are plain URLs. */
export function Pagination({
  page,
  totalPages,
  basePath,
  searchParams
}: {
  page: number;
  totalPages: number;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;

  const hrefFor = (p: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams ?? {})) if (v) params.set(k, v);
    params.set("page", String(p));
    return `${basePath}?${params.toString()}`;
  };

  const pages: (number | "gap")[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "gap") pages.push("gap");
  }

  const nav =
    "inline-flex min-h-[40px] min-w-[40px] items-center justify-center px-2 font-mono text-[0.8125rem] transition-colors duration-150";

  return (
    <nav className="mt-14 flex items-center justify-center gap-1" aria-label="Pagination">
      <Link
        href={hrefFor(Math.max(1, page - 1))}
        aria-disabled={page === 1}
        tabIndex={page === 1 ? -1 : undefined}
        className={clsx(nav, "border border-ink/15 text-ink hover:border-ink", page === 1 && "pointer-events-none opacity-35")}
      >
        <span className="sr-only">Previous page</span>
        <span aria-hidden="true">&larr;</span>
      </Link>

      {pages.map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1.5 text-stone-faint" aria-hidden="true">
            &hellip;
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === page ? "page" : undefined}
            className={clsx(
              nav,
              p === page
                ? "bg-ink text-bone"
                : "border border-ink/15 text-ink hover:border-ink hover:bg-ink hover:text-bone"
            )}
          >
            {p}
            {p === page && <span className="sr-only"> (current page)</span>}
          </Link>
        )
      )}

      <Link
        href={hrefFor(Math.min(totalPages, page + 1))}
        aria-disabled={page === totalPages}
        tabIndex={page === totalPages ? -1 : undefined}
        className={clsx(
          nav,
          "border border-ink/15 text-ink hover:border-ink",
          page === totalPages && "pointer-events-none opacity-35"
        )}
      >
        <span className="sr-only">Next page</span>
        <span aria-hidden="true">&rarr;</span>
      </Link>
    </nav>
  );
}
