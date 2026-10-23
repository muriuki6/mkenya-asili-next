import { BLOCKED_IDENTIFIERS } from "./sensitive";

/**
 * The first line of defence for console SQL — and explicitly not the last.
 *
 * The real controls are elsewhere: the console runs on a connection opened
 * read-only (`readonly: true`, plus `query_only`), so SQLite itself refuses any
 * write; the statement must be a reader; and it runs in a worker that is killed
 * on a timeout. This policy exists to give a clear message early, to refuse the
 * few read-only-but-dangerous constructs (ATTACH reaches other files, extension
 * loading and file functions reach the filesystem), and to keep credentials out
 * of results.
 *
 * Pure and synchronous so it can be unit-tested without a database.
 */

export const MAX_SQL_LENGTH = 20_000;

const ALLOWED_FIRST = new Set(["select", "with", "values", "explain", "pragma"]);

const ALLOWED_PRAGMAS = new Set([
  "table_info",
  "table_xinfo",
  "table_list",
  "index_list",
  "index_info",
  "index_xinfo",
  "foreign_key_list",
  "foreign_keys",
  "database_list",
  "compile_options",
  "page_count",
  "page_size",
  "journal_mode",
  "user_version",
  "schema_version",
  "encoding"
]);

/** Words that are refused wherever they appear in the statement. */
const FORBIDDEN = [
  "attach",
  "detach",
  "load_extension",
  "readfile",
  "writefile",
  "edit",
  "fts3_tokenizer",
  "zipfile"
];

const WRITE_WORDS = ["insert", "update", "delete", "drop", "alter", "create", "truncate", "vacuum", "reindex", "analyze", "replace", "begin", "commit", "rollback", "savepoint", "release"];

export type PolicyResult =
  | { ok: true; sql: string; kind: "select" | "pragma" | "explain" }
  | { ok: false; reason: string; line?: number };

/**
 * Blank out comments and the inside of string literals / quoted identifiers,
 * keeping every character position so line numbers still line up.
 */
export function skeleton(sql: string): string {
  let out = "";
  let i = 0;
  const n = sql.length;
  const blank = (s: string) => s.replace(/[^\n]/g, " ");
  while (i < n) {
    const c = sql[i]!;
    const d = sql[i + 1];
    if (c === "-" && d === "-") {
      const end = sql.indexOf("\n", i);
      const stop = end === -1 ? n : end;
      out += blank(sql.slice(i, stop));
      i = stop;
    } else if (c === "/" && d === "*") {
      const end = sql.indexOf("*/", i + 2);
      const stop = end === -1 ? n : end + 2;
      out += blank(sql.slice(i, stop));
      i = stop;
    } else if (c === "'" || c === '"' || c === "`" || c === "[") {
      const close = c === "[" ? "]" : c;
      let j = i + 1;
      while (j < n) {
        if (sql[j] === close) {
          if (close !== "]" && sql[j + 1] === close) {
            j += 2;
            continue;
          }
          break;
        }
        j++;
      }
      const stop = Math.min(j + 1, n);
      // Keep the delimiters so identifiers such as "users" still read as quoted.
      out += c + blank(sql.slice(i + 1, Math.max(i + 1, stop - 1))) + (stop - 1 > i ? close : "");
      i = stop;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let k = 0; k < index && k < text.length; k++) if (text[k] === "\n") line++;
  return line;
}

/** The identifiers a query mentions inside quotes, for the blocked-identifier check. */
function quotedIdentifiers(sql: string): string[] {
  const found: string[] = [];
  const re = /"((?:[^"]|"")*)"|`([^`]*)`|\[([^\]]*)\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sql))) found.push((m[1] ?? m[2] ?? m[3] ?? "").toLowerCase());
  return found;
}

export function checkReadOnlySql(input: string): PolicyResult {
  const sql = input.replace(/\u0000/g, "").trim();
  if (!sql) return { ok: false, reason: "Enter a query to run." };
  if (sql.length > MAX_SQL_LENGTH) return { ok: false, reason: `That query is longer than ${MAX_SQL_LENGTH.toLocaleString()} characters.` };

  const sk = skeleton(sql);
  const lower = sk.toLowerCase();

  // One statement only. A trailing semicolon is fine; anything after is not.
  const body = lower.replace(/[\s;]+$/g, "");
  const semi = body.indexOf(";");
  if (semi !== -1) {
    return { ok: false, reason: "Only one statement can be run at a time.", line: lineOf(sql, semi) };
  }

  const first = /^\s*([a-z_]+)/.exec(body)?.[1];
  if (!first) return { ok: false, reason: "That does not look like an SQL statement." };

  if (!ALLOWED_FIRST.has(first)) {
    if (WRITE_WORDS.includes(first)) {
      return {
        ok: false,
        reason: `${first.toUpperCase()} is not available. The SQL console is read-only; write mode is disabled and cannot be switched on from this screen.`,
        line: 1
      };
    }
    return { ok: false, reason: `Statements starting with ${first.toUpperCase()} are not supported. Use SELECT, WITH, EXPLAIN or a read-only PRAGMA.`, line: 1 };
  }

  for (const word of FORBIDDEN) {
    const m = new RegExp(`\\b${word}\\b`).exec(body);
    if (m) return { ok: false, reason: `${word.toUpperCase()} is not permitted in the SQL console.`, line: lineOf(sql, m.index) };
  }

  const wordsToCheck = [...BLOCKED_IDENTIFIERS];
  const quoted = quotedIdentifiers(sql);
  for (const id of wordsToCheck) {
    const m = new RegExp(`\\b${id}\\b`).exec(body);
    if (m || quoted.includes(id)) {
      return {
        ok: false,
        reason: `“${id}” holds credentials or session secrets and cannot be queried from the console.`,
        line: m ? lineOf(sql, m.index) : 1
      };
    }
  }

  if (first === "pragma") {
    const m = /^\s*pragma\s+(?:[a-z_]+\.)?([a-z_]+)\s*(\(|=|$)/.exec(body);
    if (!m) return { ok: false, reason: "Unrecognised PRAGMA.", line: 1 };
    if (m[2] === "=" || body.includes("=")) return { ok: false, reason: "PRAGMA values cannot be set from the console.", line: 1 };
    if (!ALLOWED_PRAGMAS.has(m[1]!)) {
      return { ok: false, reason: `PRAGMA ${m[1]} is not in the read-only allow-list (${[...ALLOWED_PRAGMAS].slice(0, 6).join(", ")}…).`, line: 1 };
    }
    return { ok: true, sql, kind: "pragma" };
  }

  // A write hidden inside a CTE (WITH x AS (…) DELETE …) is still caught: the
  // connection is read-only and the statement must be a reader. Say so politely.
  if (first === "with" && /\)\s*(insert|update|delete|replace)\b/.test(body)) {
    return { ok: false, reason: "Write statements are not available: the SQL console is read-only." };
  }

  return { ok: true, sql, kind: first === "explain" ? "explain" : "select" };
}

/**
 * Where SQLite said the problem was. SQLite reports `near "x": syntax error`
 * rather than a position, so the first occurrence of the quoted token is used.
 */
export function locateError(sql: string, message: string): { line?: number; column?: number } {
  const m = /near "([^"]+)"/.exec(message);
  if (!m) return {};
  const idx = sql.indexOf(m[1]!);
  if (idx === -1) return {};
  const line = lineOf(sql, idx);
  const column = idx - (sql.lastIndexOf("\n", idx - 1) + 1) + 1;
  return { line, column };
}
