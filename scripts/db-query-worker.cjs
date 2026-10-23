/* Runs ONE read-only query for the admin SQL console, in its own thread.
 *
 * A worker, not the request thread, because better-sqlite3 is synchronous: a
 * slow query would freeze the whole server, and there is no cancel API. Running
 * it here lets the parent terminate the thread on a timeout or when the browser
 * cancels, which is the only reliable way to stop a running SQLite statement.
 *
 * The connection is opened read-only. SQLite itself refuses writes; nothing in
 * this file relies on keyword filtering for that.
 */
const { parentPort, workerData } = require("node:worker_threads");
const Database = require("better-sqlite3");

const { dbPath, sql, limit, masked } = workerData;
const maskedSet = new Set(masked);

function cell(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "bigint") return v.toString();
  if (Buffer.isBuffer(v)) return `[binary ${v.length} bytes]`;
  if (typeof v === "string" && v.length > 2000) return v.slice(0, 2000) + `… (${v.length} characters)`;
  return v;
}

try {
  const db = new Database(dbPath, { readonly: true, fileMustExist: true });
  db.pragma("query_only = ON");
  const started = process.hrtime.bigint();
  const stmt = db.prepare(sql);
  if (!stmt.reader) {
    throw new Error("This statement does not return rows. The console only runs queries that read data.");
  }
  stmt.raw(true);
  const columns = stmt.columns().map((c) => c.name);
  const hide = columns.map((c) => maskedSet.has(c.toLowerCase()));
  const rows = [];
  let truncated = false;
  for (const r of stmt.iterate()) {
    if (rows.length >= limit) {
      truncated = true;
      break;
    }
    rows.push(r.map((v, i) => (hide[i] ? "•••••• (hidden)" : cell(v))));
  }
  const ms = Number(process.hrtime.bigint() - started) / 1e6;
  db.close();
  parentPort.postMessage({ ok: true, columns, rows, truncated, durationMs: Math.round(ms * 10) / 10 });
} catch (err) {
  parentPort.postMessage({ ok: false, message: String((err && err.message) || err) });
}
