import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { requirePermission } from "@/lib/admin/actor";
import { browseTable, describeTable, listObjects } from "@/lib/admin/database/introspect";
import { displayCell, isMaskedColumn, MASK } from "@/lib/admin/database/sensitive";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";

export const metadata: Metadata = { title: "Admin · Database explorer" };
export const dynamic = "force-dynamic";
const PAGE_SIZE = 25;

type SP = { table?: string; find?: string; q?: string; sort?: string; dir?: string; page?: string; row?: string };

const card = "rounded-[20px] bg-white p-6 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]";

export default async function ExplorerPage({ searchParams }: { searchParams: SP }) {
  await requirePermission("database.view", "/admin/database/explorer");
  const objects = listObjects();
  const find = searchParams.find?.trim().toLowerCase();
  const shown = find ? objects.filter((o) => o.name.toLowerCase().includes(find)) : objects;
  const current = objects.find((o) => o.name === searchParams.table);

  const href = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged = { table: searchParams.table, q: searchParams.q, sort: searchParams.sort, dir: searchParams.dir, page: searchParams.page, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, String(v));
    return `/admin/database/explorer?${p.toString()}`;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <aside className={clsx(card, "!p-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:self-start lg:overflow-auto")} aria-label="Tables and views">
        <form method="get" action="/admin/database/explorer" className="mb-3">
          {searchParams.table && <input type="hidden" name="table" value={searchParams.table} />}
          <label className="sr-only" htmlFor="find">Find a table</label>
          <input id="find" name="find" defaultValue={searchParams.find} placeholder="Find a table…" className="h-10 w-full rounded-xl border border-[rgb(236_221_215)] px-3 text-[0.85rem] focus:border-brand focus:outline-none" />
        </form>
        <ul className="space-y-0.5">
          {shown.map((o) => (
            <li key={o.name}>
              <Link
                href={`/admin/database/explorer?table=${encodeURIComponent(o.name)}`}
                aria-current={o.name === searchParams.table ? "page" : undefined}
                className={clsx("flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[0.8125rem] hover:bg-brand/5", o.name === searchParams.table ? "bg-brand/10 font-medium text-brand" : "text-ink")}
              >
                <span className="min-w-0 truncate">{o.name}</span>
                <span className="flex flex-none items-center gap-1.5">
                  {o.type === "view" && <span className="rounded bg-ink/10 px-1.5 text-[0.6rem] uppercase">view</span>}
                  <span className="font-mono text-[0.65rem] text-stone">{o.rows ?? "—"}</span>
                </span>
              </Link>
            </li>
          ))}
          {shown.length === 0 && <li className="px-2 py-3 text-[0.8rem] text-stone">No table matches “{searchParams.find}”.</li>}
        </ul>
        <p className="mt-3 text-[0.7rem] text-stone">{objects.filter((o) => o.type === "table").length} tables · {objects.filter((o) => o.type === "view").length} views</p>
      </aside>

      <div className="min-w-0 space-y-6">
        {!current ? (
          <EmptyState title={searchParams.table ? "No such table" : "Choose a table"} body={searchParams.table ? "That name is not in this database." : "Pick a table on the left to see its structure and records."} />
        ) : (
          <TableView name={current.name} type={current.type} sp={searchParams} href={href} />
        )}
      </div>
    </div>
  );
}

function TableView({ name, type, sp, href }: { name: string; type: "table" | "view"; sp: SP; href: (o: Partial<SP>) => string }) {
  const info = describeTable(name);
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const dir = sp.dir === "desc" ? "desc" : "asc";
  const res = browseTable({ table: name, page, pageSize: PAGE_SIZE, q: sp.q, sort: sp.sort, dir });
  const totalPages = Math.max(1, Math.ceil(res.total / PAGE_SIZE));
  const rowIdx = sp.row !== undefined ? Number(sp.row) : NaN;
  const selected = Number.isInteger(rowIdx) ? res.rows[rowIdx] : undefined;
  const fkByCol = new Map(info.foreignKeys.map((f) => [f.from, f]));

  const exportQs = new URLSearchParams({ table: name, ...(sp.q ? { q: sp.q } : {}), ...(sp.sort ? { sort: sp.sort, dir } : {}) }).toString();

  return (
    <>
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-[1.3rem] text-ink">
            {name} <span className="ml-1 rounded-full bg-brand/10 px-2.5 py-0.5 align-middle font-sans text-[0.65rem] font-medium uppercase tracking-wider text-brand">{type}</span>
          </h2>
          <p className="text-[0.8rem] text-stone">{info.columns.length} columns · {res.withheld ? "rows withheld" : `${res.total.toLocaleString()} rows (exact)`}</p>
        </div>

        <h3 className="mt-5 font-mono text-[0.625rem] uppercase tracking-wider text-stone">Columns</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-[0.8125rem]">
            <thead>
              <tr className="font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                <th className="py-2 pr-3">#</th><th className="pr-3">Name</th><th className="pr-3">Type</th><th className="pr-3">Null</th><th className="pr-3">Default</th><th>Keys</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {info.columns.map((c) => {
                const fk = fkByCol.get(c.name);
                return (
                  <tr key={c.cid}>
                    <td className="py-1.5 pr-3 font-mono text-stone">{c.cid + 1}</td>
                    <td className="pr-3 font-medium text-ink">{c.name}</td>
                    <td className="pr-3 font-mono text-[0.75rem] text-ink">{c.type}</td>
                    <td className="pr-3 text-ink">{c.notNull ? "NOT NULL" : "nullable"}</td>
                    <td className="pr-3 font-mono text-[0.75rem] text-stone">{c.default ?? "—"}</td>
                    <td className="space-x-1.5">
                      {c.pk > 0 && <span className="rounded bg-brand/10 px-1.5 py-0.5 text-[0.65rem] font-medium text-brand">PK</span>}
                      {fk && (
                        <Link href={`/admin/database/explorer?table=${encodeURIComponent(fk.table)}`} className="rounded bg-ink/10 px-1.5 py-0.5 text-[0.65rem] text-ink hover:text-brand">
                          FK → {fk.table}.{fk.to}
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-mono text-[0.625rem] uppercase tracking-wider text-stone">Indexes &amp; constraints</h3>
            {info.indexes.length === 0 ? <p className="mt-2 text-[0.8rem] text-stone">None.</p> : (
              <ul className="mt-2 space-y-1.5 text-[0.8rem]">
                {info.indexes.map((i) => (
                  <li key={i.name}><span className="font-mono text-[0.75rem] text-ink">{i.name}</span> <span className="text-stone">({i.columns.join(", ")}){i.unique ? " · unique" : ""}{i.origin === "pk" ? " · primary key" : i.origin === "u" ? " · unique constraint" : ""}{i.partial ? " · partial" : ""}</span></li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="font-mono text-[0.625rem] uppercase tracking-wider text-stone">Relationships</h3>
            {info.foreignKeys.length === 0 && info.referencedBy.length === 0 ? <p className="mt-2 text-[0.8rem] text-stone">No foreign keys in or out.</p> : (
              <ul className="mt-2 space-y-1.5 text-[0.8rem] text-ink">
                {info.foreignKeys.map((f) => (
                  <li key={`o${f.from}`}>{name}.{f.from} → <Link className="text-brand underline" href={`/admin/database/explorer?table=${encodeURIComponent(f.table)}`}>{f.table}</Link>.{f.to} <span className="text-stone">(on delete {f.onDelete.toLowerCase()})</span></li>
                ))}
                {info.referencedBy.map((r) => (
                  <li key={`i${r.table}${r.from}`}><Link className="text-brand underline" href={`/admin/database/explorer?table=${encodeURIComponent(r.table)}`}>{r.table}</Link>.{r.from} → {name}.{r.to}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {info.createSql && (
          <details className="mt-5">
            <summary className="cursor-pointer text-[0.8rem] text-brand">Definition (CREATE statement)</summary>
            <pre className="mt-2 max-h-72 overflow-auto rounded-xl bg-ink p-4 font-mono text-[0.72rem] leading-relaxed text-bone">{info.createSql}</pre>
          </details>
        )}
      </section>

      <section className={card}>
        <form method="get" action="/admin/database/explorer" className="flex flex-wrap items-center gap-3">
          <input type="hidden" name="table" value={name} />
          {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
          {sp.dir && <input type="hidden" name="dir" value={sp.dir} />}
          <label className="min-w-[14rem] flex-1">
            <span className="sr-only">Search records</span>
            <input type="search" name="q" defaultValue={sp.q} placeholder="Search every column…" className="h-11 w-full rounded-xl border border-[rgb(236_221_215)] px-4 text-[0.9rem] focus:border-brand focus:outline-none" />
          </label>
          <button className="admin-btn">Search</button>
          {sp.q && <Link className="admin-btn-ghost" href={href({ q: undefined, page: undefined, row: undefined })}>Clear</Link>}
          {!res.withheld && <a className="admin-btn-ghost" href={`/admin/database/export?${exportQs}`}>Export CSV</a>}
        </form>

        {res.withheld ? (
          <p className="mt-5 rounded-xl bg-ivory p-4 text-[0.85rem] text-stone">This table holds credentials or session secrets, so its rows are never shown here. Its structure is still listed above.</p>
        ) : res.rows.length === 0 ? (
          <p className="mt-5 text-[0.9rem] text-stone">{sp.q ? "No record matches that search." : "This table has no records."}</p>
        ) : (
          <>
            <p className="mt-4 text-[0.75rem] text-stone">Showing {(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + res.rows.length} of {res.total.toLocaleString()}. Select a row to read it in full.</p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-[0.78rem]">
                <thead>
                  <tr>
                    <th className="w-10 py-2" />
                    {res.columns.map((c) => {
                      const next = sp.sort === c && dir === "asc" ? "desc" : "asc";
                      const sortable = !isMaskedColumn(c);
                      return (
                        <th key={c} scope="col" aria-sort={sp.sort === c ? (dir === "asc" ? "ascending" : "descending") : undefined} className="whitespace-nowrap px-2 py-2 font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                          {sortable ? <Link href={href({ sort: c, dir: next, page: undefined, row: undefined })} className="hover:text-brand">{c}{sp.sort === c ? (dir === "asc" ? " ↑" : " ↓") : ""}</Link> : c}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {res.rows.map((r, i) => (
                    <tr key={i} className={clsx(String(i) === sp.row && "bg-brand/5")}>
                      <td className="py-1.5 pr-1"><Link aria-label={`Open row ${(page - 1) * PAGE_SIZE + i + 1}`} href={href({ row: String(i) })} className="text-brand">▸</Link></td>
                      {r.cells.map((c, j) => (
                        <td key={j} className={clsx("max-w-[16rem] truncate px-2 py-1.5 text-ink", c === "NULL" && "text-stone/70 italic", c === MASK && "text-stone")} title={c.length > 40 ? c : undefined}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={totalPages} basePath="/admin/database/explorer" searchParams={{ table: name, q: sp.q, sort: sp.sort, dir: sp.dir }} />
          </>
        )}
      </section>

      {selected && (
        <section className={card} aria-label="Record detail">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-[1.15rem] text-ink">Record detail</h2>
            <Link href={href({ row: undefined })} className="text-[0.8rem] text-brand underline">Close</Link>
          </div>
          <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-[minmax(8rem,14rem)_1fr]">
            {res.columns.map((c, i) => (
              <div key={c} className="contents">
                <dt className="font-mono text-[0.7rem] uppercase tracking-wider text-stone">{c}</dt>
                <dd className="break-words text-[0.85rem] text-ink">{displayCell(selected.raw[i], 4000)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}
