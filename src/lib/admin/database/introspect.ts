import "server-only";
import { readonlyDb, quoteIdent, fileSizes, DB_PATH } from "./connection";
import { isMaskedColumn, ROWLESS_TABLES, MASK, displayCell } from "./sensitive";

export type DbObject = { name: string; type: "table" | "view"; rows: number | null };
export type Column = { cid: number; name: string; type: string; notNull: boolean; default: string | null; pk: number; hidden: boolean };
export type ForeignKey = { from: string; table: string; to: string; onUpdate: string; onDelete: string };
export type IndexInfo = { name: string; unique: boolean; origin: string; columns: string[]; partial: boolean };

export function listObjects(): DbObject[] {
  const db = readonlyDb();
  const rows = db
    .prepare("select name, type from sqlite_master where type in ('table','view') and name not like 'sqlite_%' order by type, name")
    .all() as { name: string; type: "table" | "view" }[];
  return rows.map((r) => {
    let n: number | null = null;
    try {
      n = (db.prepare(`select count(*) as c from ${quoteIdent(r.name)}`).get() as { c: number }).c;
    } catch {
      n = null;
    }
    return { name: r.name, type: r.type, rows: n };
  });
}

export function objectNames(): Set<string> {
  return new Set(listObjects().map((o) => o.name));
}

export function describeTable(name: string) {
  const db = readonlyDb();
  const q = quoteIdent(name);
  const columns = (db.pragma(`table_xinfo(${q})`) as { cid: number; name: string; type: string; notnull: number; dflt_value: string | null; pk: number; hidden: number }[]).map(
    (c): Column => ({ cid: c.cid, name: c.name, type: c.type || "—", notNull: !!c.notnull, default: c.dflt_value, pk: c.pk, hidden: !!c.hidden })
  );
  const fks = (db.pragma(`foreign_key_list(${q})`) as { from: string; table: string; to: string; on_update: string; on_delete: string }[]).map(
    (f): ForeignKey => ({ from: f.from, table: f.table, to: f.to, onUpdate: f.on_update, onDelete: f.on_delete })
  );
  const indexes = (db.pragma(`index_list(${q})`) as { name: string; unique: number; origin: string; partial: number }[]).map((i): IndexInfo => {
    const cols = (db.pragma(`index_info(${quoteIdent(i.name)})`) as { name: string | null }[]).map((c) => c.name ?? "(expression)");
    return { name: i.name, unique: !!i.unique, origin: i.origin, columns: cols, partial: !!i.partial };
  });
  const sqlRow = db.prepare("select sql, type from sqlite_master where name = ?").get(name) as { sql: string | null; type: string } | undefined;
  // Tables that point at this one.
  const referencedBy: { table: string; from: string; to: string }[] = [];
  for (const o of listObjects()) {
    if (o.type !== "table") continue;
    for (const f of db.pragma(`foreign_key_list(${quoteIdent(o.name)})`) as { from: string; table: string; to: string }[]) {
      if (f.table === name) referencedBy.push({ table: o.name, from: f.from, to: f.to });
    }
  }
  return { columns, foreignKeys: fks, indexes, createSql: sqlRow?.sql ?? null, type: (sqlRow?.type ?? "table") as "table" | "view", referencedBy };
}

export type BrowseArgs = { table: string; page: number; pageSize: number; q?: string; sort?: string; dir?: "asc" | "desc" };

export type BrowseResult = {
  columns: string[];
  rows: { cells: string[]; raw: unknown[] }[];
  total: number;
  withheld: boolean;
};

/** Page through a table. Table and column names are checked against the live catalogue, never interpolated raw. */
export function browseTable(a: BrowseArgs): BrowseResult {
  const db = readonlyDb();
  const info = describeTable(a.table);
  const columns = info.columns.filter((c) => !c.hidden).map((c) => c.name);
  if (ROWLESS_TABLES.has(a.table)) return { columns, rows: [], total: 0, withheld: true };

  const q = quoteIdent(a.table);
  const params: unknown[] = [];
  let where = "";
  const term = a.q?.trim();
  if (term) {
    const searchable = columns.filter((c) => !isMaskedColumn(c));
    where = ` where ${searchable.map((c) => `cast(${quoteIdent(c)} as text) like ? escape '\\'`).join(" or ")}`;
    const like = `%${term.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    for (let i = 0; i < searchable.length; i++) params.push(like);
  }
  const sortable = a.sort && columns.includes(a.sort) && !isMaskedColumn(a.sort) ? a.sort : null;
  const order = sortable ? ` order by ${quoteIdent(sortable)} ${a.dir === "desc" ? "desc" : "asc"}` : "";

  const total = (db.prepare(`select count(*) as c from ${q}${where}`).get(...params) as { c: number }).c;
  const raw = db
    .prepare(`select ${columns.map(quoteIdent).join(", ")} from ${q}${where}${order} limit ? offset ?`)
    .raw(true)
    .all(...params, a.pageSize, (a.page - 1) * a.pageSize) as unknown[][];

  const rows = raw.map((r) => ({
    raw: r.map((v, i) => (isMaskedColumn(columns[i]!) ? MASK : v)),
    cells: r.map((v, i) => (isMaskedColumn(columns[i]!) ? MASK : displayCell(v)))
  }));
  return { columns, rows, total, withheld: false };
}

export function overview() {
  const db = readonlyDb();
  const objs = listObjects();
  const sizes = fileSizes();
  const version = (db.prepare("select sqlite_version() as v").get() as { v: string }).v;
  const pageSize = db.pragma("page_size", { simple: true }) as number;
  const pageCount = db.pragma("page_count", { simple: true }) as number;
  const free = db.pragma("freelist_count", { simple: true }) as number;
  const journal = db.pragma("journal_mode", { simple: true }) as string;
  const idx = (db.prepare("select count(*) as c from sqlite_master where type='index' and name not like 'sqlite_%'").get() as { c: number }).c;
  const tables = objs.filter((o) => o.type === "table");
  return {
    engine: "SQLite",
    version,
    driver: "better-sqlite3",
    file: DB_PATH.split("/").pop() ?? "database",
    journal,
    sizeBytes: sizes.main,
    walBytes: sizes.wal,
    logicalBytes: pageSize * pageCount,
    freeBytes: pageSize * free,
    tables: tables.length,
    views: objs.length - tables.length,
    indexes: idx,
    totalRows: tables.reduce((s, t) => s + (t.rows ?? 0), 0),
    objects: objs
  };
}

export function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

/** Schema only — CREATE statements, no row data. */
export function schemaSql(): string {
  const db = readonlyDb();
  const rows = db.prepare("select sql from sqlite_master where sql is not null and name not like 'sqlite_%' order by type desc, name").all() as { sql: string }[];
  return rows.map((r) => `${r.sql};`).join("\n\n") + "\n";
}
