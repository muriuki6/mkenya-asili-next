"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { toCsv } from "@/lib/admin/database/csv";

type Table = { name: string; columns: string[] };
type HistoryItem = { at: string; sql: string; ok: boolean; rows?: number; ms?: number; error?: string };
type Saved = { id: string; name: string; sql: string; createdAt: string };
type Result =
  | { ok: true; columns: string[]; rows: unknown[][]; truncated: boolean; durationMs: number; limit: number }
  | { ok: false; kind: string; message: string; line?: number; column?: number; durationMs?: number };

const LH = 20; // line height in px — gutter, highlight and textarea must agree
const KEYWORDS = new Set(
  "select from where and or not null is in like between join left right inner outer cross on as group by order having limit offset distinct union all case when then else end with asc desc count sum avg min max cast exists explain query plan pragma values over partition coalesce ifnull".split(" ")
);

function tokenise(text: string) {
  const re = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:[^']|'')*'?|"(?:[^"]|"")*"?|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b|[\s\S]/g;
  const out: { t: string; c: string }[] = [];
  for (const m of text.matchAll(re)) {
    const s = m[0];
    let c = "";
    if (s.startsWith("--") || s.startsWith("/*")) c = "text-stone italic";
    else if (s[0] === "'") c = "text-[#2f7d4f]";
    else if (s[0] === '"') c = "text-[#8a5a00]";
    else if (/^\d/.test(s)) c = "text-[#2b5fb3]";
    else if (/^[A-Za-z_]/.test(s) && KEYWORDS.has(s.toLowerCase())) c = "font-semibold text-brand";
    out.push({ t: s, c });
  }
  return out;
}

/** A small formatter: upper-case keywords, one major clause per line. Never touches strings or comments. */
function format(text: string): string {
  const major = /^(select|from|where|group|order|having|limit|offset|union|left|right|inner|cross|join|with)$/i;
  let out = "";
  for (const { t } of tokenise(text)) {
    if (/^[A-Za-z_]/.test(t) && KEYWORDS.has(t.toLowerCase())) {
      const up = t.toUpperCase();
      if (major.test(t) && out.trim() && !/\n\s*$/.test(out)) out = out.replace(/[ \t]+$/, "") + "\n";
      out += up;
    } else out += t;
  }
  return out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

const SAMPLE = "SELECT name, type\nFROM sqlite_master\nWHERE type = 'table'\nORDER BY name\nLIMIT 20;";

export function SqlWorkspace({ tables, history: initialHistory, saved: initialSaved }: { tables: Table[]; history: HistoryItem[]; saved: Saved[] }) {
  const [sql, setSql] = useState(SAMPLE);
  const [limit, setLimit] = useState(500);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [history, setHistory] = useState(initialHistory);
  const [saved, setSaved] = useState(initialSaved);
  const [saveName, setSaveName] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const abort = useRef<AbortController | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const gutter = useRef<HTMLDivElement>(null);

  const lines = sql.split("\n").length;
  const tokens = useMemo(() => tokenise(sql), [sql]);
  const errLine = result && !result.ok ? result.line : undefined;

  const sync = () => {
    const a = area.current;
    if (!a) return;
    if (layer.current) {
      layer.current.scrollTop = a.scrollTop;
      layer.current.scrollLeft = a.scrollLeft;
    }
    if (gutter.current) gutter.current.scrollTop = a.scrollTop;
  };

  const run = useCallback(async () => {
    if (running) return;
    const ctl = new AbortController();
    abort.current = ctl;
    setRunning(true);
    setResult(null);
    setNote(null);
    const started = Date.now();
    try {
      const res = await fetch("/admin/database/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql, limit }),
        signal: ctl.signal
      });
      const data = await res.json();
      if (!res.ok) {
        setResult({ ok: false, kind: "error", message: data.error ?? "The request was refused." });
      } else {
        setResult(data as Result);
        const d = data as Result;
        setHistory((h) => [{ at: new Date().toISOString(), sql, ok: d.ok, rows: d.ok ? d.rows.length : undefined, ms: d.durationMs, error: d.ok ? undefined : d.message }, ...h].slice(0, 30));
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") setResult({ ok: false, kind: "cancelled", message: "Query cancelled.", durationMs: Date.now() - started });
      else setResult({ ok: false, kind: "error", message: "Could not reach the server." });
    } finally {
      setRunning(false);
      abort.current = null;
    }
  }, [sql, limit, running]);

  const cancel = () => abort.current?.abort();

  async function save() {
    setNote(null);
    const res = await fetch("/admin/database/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: saveName, sql }) });
    const data = await res.json();
    if (!res.ok) return setNote(data.error ?? "Could not save.");
    setSaved((s) => [data.saved, ...s]);
    setSaveName("");
    setNote("Saved.");
  }
  async function remove(id: string) {
    const res = await fetch(`/admin/database/saved?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) setSaved((s) => s.filter((x) => x.id !== id));
  }

  const insert = (text: string) => {
    const a = area.current;
    if (!a) return setSql((s) => s + text);
    const { selectionStart: s, selectionEnd: e } = a;
    setSql(sql.slice(0, s) + text + sql.slice(e));
    requestAnimationFrame(() => {
      a.focus();
      a.selectionStart = a.selectionEnd = s + text.length;
    });
  };

  const download = () => {
    if (!result?.ok) return;
    const blob = new Blob([toCsv(result.columns, result.rows)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "query-result.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const copy = async () => {
    if (!result?.ok) return;
    const tsv = [result.columns.join("\t"), ...result.rows.map((r) => r.map((c) => (c === null ? "" : String(c))).join("\t"))].join("\n");
    try {
      await navigator.clipboard.writeText(tsv);
      setNote("Results copied.");
    } catch {
      setNote("Your browser blocked copying.");
    }
  };

  const shownTables = tables.filter((t) => t.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_18rem]">
      <div className="min-w-0 space-y-5">
        <section className="rounded-[20px] bg-white p-5 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={run} disabled={running} className="admin-btn disabled:opacity-60">{running ? "Running…" : "Run (Ctrl+Enter)"}</button>
            <button type="button" onClick={cancel} disabled={!running} className="admin-btn-ghost disabled:opacity-40">Cancel</button>
            <button type="button" onClick={() => setSql(format(sql))} className="admin-btn-ghost">Format</button>
            <button type="button" onClick={() => { setSql(""); setResult(null); area.current?.focus(); }} className="admin-btn-ghost">Clear</button>
            <label className="ml-auto flex items-center gap-2 text-[0.8rem] text-stone">
              Row limit
              <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="h-9 rounded-lg border border-[rgb(236_221_215)] bg-white px-2 text-ink">
                {[100, 500, 1000].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>

          <div className="relative mt-4 flex overflow-hidden rounded-xl border border-[rgb(236_221_215)] bg-[#fffdfb] font-mono text-[13px]" style={{ lineHeight: `${LH}px` }}>
            <div ref={gutter} aria-hidden="true" className="w-12 flex-none overflow-hidden border-r border-ink/10 bg-ink/[0.03] py-3 pr-2 text-right text-stone select-none" style={{ height: 260 }}>
              {Array.from({ length: Math.max(lines, 1) }, (_, i) => (
                <div key={i} className={clsx(errLine === i + 1 && "font-semibold text-danger")}>{i + 1}</div>
              ))}
            </div>
            <div className="relative min-w-0 flex-1" style={{ height: 260 }}>
              <div ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden whitespace-pre p-3">
                {errLine && <div className="absolute left-0 right-0 bg-danger/10" style={{ top: 12 + (errLine - 1) * LH, height: LH }} />}
                <div className="relative">{tokens.map((tk, i) => <span key={i} className={tk.c}>{tk.t}</span>)}{"\n"}</div>
              </div>
              <textarea
                ref={area}
                value={sql}
                onChange={(e) => setSql(e.target.value)}
                onScroll={sync}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); void run(); }
                  if (e.key === "Tab") { e.preventDefault(); insert("  "); }
                }}
                spellCheck={false}
                wrap="off"
                aria-label="SQL query"
                className="absolute inset-0 h-full w-full resize-none whitespace-pre bg-transparent p-3 text-transparent caret-ink outline-none focus:ring-2 focus:ring-brand/30"
                style={{ lineHeight: `${LH}px`, fontFamily: "inherit", fontSize: "inherit" }}
              />
            </div>
          </div>
          <p className="mt-2 text-[0.75rem] text-stone">Read-only: SELECT, WITH, EXPLAIN and a few PRAGMAs, one statement at a time, SQLite dialect. Stops after 8 seconds. Credential columns are hidden.</p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="save-name">Name this query</label>
            <input id="save-name" value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="Name to save this query…" className="h-10 min-w-[12rem] flex-1 rounded-xl border border-[rgb(236_221_215)] px-3 text-[0.85rem] focus:border-brand focus:outline-none" />
            <button type="button" onClick={save} disabled={!saveName.trim() || !sql.trim()} className="admin-btn-ghost disabled:opacity-40">Save query</button>
          </div>
        </section>

        <section className="rounded-[20px] bg-white p-5 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[1.1rem] text-ink">Results</h2>
            {result?.ok && (
              <div className="flex gap-2">
                <button type="button" onClick={copy} className="admin-btn-ghost">Copy</button>
                <button type="button" onClick={download} className="admin-btn-ghost">Download CSV</button>
              </div>
            )}
          </div>
          {note && <p className="mt-2 text-[0.8rem] text-brand">{note}</p>}
          {running && <p className="mt-3 text-[0.9rem] text-stone">Running…</p>}
          {!running && !result && <p className="mt-3 text-[0.9rem] text-stone">Run a query to see rows here.</p>}
          {result && !result.ok && (
            <div role="alert" className="mt-3 rounded-xl border border-danger/30 bg-danger/5 p-4 text-[0.85rem] text-ink">
              <p className="font-medium text-danger">{result.kind === "blocked" ? "Not allowed" : result.kind === "timeout" ? "Stopped" : result.kind === "cancelled" ? "Cancelled" : "Query error"}</p>
              <p className="mt-1">{result.message}</p>
              {result.line && <p className="mt-1 font-mono text-[0.75rem] text-stone">Line {result.line}{result.column ? `, column ${result.column}` : ""}</p>}
            </div>
          )}
          {result?.ok && (
            <>
              <p className="mt-2 text-[0.8rem] text-stone">
                {result.rows.length.toLocaleString()} row{result.rows.length === 1 ? "" : "s"} · {result.durationMs} ms{result.truncated ? ` · stopped at the ${result.limit}-row limit; narrow the query to see the rest` : ""}
              </p>
              {result.rows.length === 0 ? (
                <p className="mt-3 text-[0.9rem] text-stone">The query ran and returned no rows.</p>
              ) : (
                <div className="mt-3 max-h-[26rem] overflow-auto rounded-xl border border-ink/10">
                  <table className="w-full min-w-max text-left text-[0.78rem]">
                    <thead className="sticky top-0 bg-ivory">
                      <tr>{result.columns.map((c, i) => <th key={i} scope="col" className="whitespace-nowrap px-3 py-2 font-mono text-[0.625rem] uppercase tracking-wider text-stone">{c}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-ink/10">
                      {result.rows.map((r, i) => (
                        <tr key={i}>{r.map((c, j) => <td key={j} className={clsx("max-w-[22rem] truncate px-3 py-1.5 text-ink", c === null && "italic text-stone/70")}>{c === null ? "NULL" : String(c)}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <aside className="space-y-5">
        <section className="rounded-[20px] bg-white p-4 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
          <h2 className="font-display text-[1rem] text-ink">Tables</h2>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter…" aria-label="Filter tables" className="mt-2 h-9 w-full rounded-lg border border-[rgb(236_221_215)] px-2.5 text-[0.8rem] focus:border-brand focus:outline-none" />
          <ul className="mt-2 max-h-56 overflow-auto text-[0.8rem]">
            {shownTables.map((t) => (
              <li key={t.name}>
                <button type="button" title={t.columns.join(", ")} onClick={() => insert(t.name)} className="w-full truncate rounded px-2 py-1 text-left hover:bg-brand/10">{t.name}</button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[0.7rem] text-stone">Click to insert a name at the cursor.</p>
        </section>

        <section className="rounded-[20px] bg-white p-4 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
          <h2 className="font-display text-[1rem] text-ink">Saved queries</h2>
          {saved.length === 0 ? <p className="mt-2 text-[0.8rem] text-stone">None yet. Saved queries are private to you.</p> : (
            <ul className="mt-2 space-y-1">
              {saved.map((s) => (
                <li key={s.id} className="flex items-center gap-1">
                  <button type="button" onClick={() => setSql(s.sql)} className="min-w-0 flex-1 truncate rounded px-2 py-1 text-left text-[0.8rem] hover:bg-brand/10" title={s.sql}>{s.name}</button>
                  <button type="button" onClick={() => remove(s.id)} aria-label={`Delete saved query ${s.name}`} className="px-1.5 text-stone hover:text-danger">×</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-[20px] bg-white p-4 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
          <h2 className="font-display text-[1rem] text-ink">History</h2>
          {history.length === 0 ? <p className="mt-2 text-[0.8rem] text-stone">Queries you run are listed here (recorded in the audit log).</p> : (
            <ul className="mt-2 max-h-72 space-y-1 overflow-auto">
              {history.map((h, i) => (
                <li key={i}>
                  <button type="button" onClick={() => setSql(h.sql)} className="w-full rounded px-2 py-1 text-left hover:bg-brand/10" title={h.error}>
                    <span className="block truncate font-mono text-[0.72rem] text-ink">{h.sql.replace(/\s+/g, " ")}</span>
                    <span className={clsx("text-[0.65rem]", h.ok ? "text-stone" : "text-danger")}>{h.ok ? `${h.rows ?? 0} rows · ${h.ms ?? "?"} ms` : "failed or refused"} · {new Date(h.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
