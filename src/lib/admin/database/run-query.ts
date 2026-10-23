import "server-only";
import path from "path";
import { Worker } from "node:worker_threads";
import { DB_PATH } from "./connection";
import { MASKED_COLUMNS } from "./sensitive";
import { checkReadOnlySql, locateError } from "./sql-policy";

export const TIMEOUT_MS = 8_000;
export const LIMITS = [100, 500, 1000] as const;
export const DEFAULT_LIMIT = 500;

export type QueryOutcome =
  | { ok: true; columns: string[]; rows: unknown[][]; truncated: boolean; durationMs: number; limit: number }
  | { ok: false; kind: "blocked" | "error" | "timeout" | "cancelled"; message: string; line?: number; column?: number; durationMs?: number };

/**
 * Run one read-only query. The policy check gives the early, friendly refusal;
 * the worker's read-only connection is what actually prevents writes.
 */
export async function runReadOnlyQuery(input: string, limitIn: number, signal?: AbortSignal): Promise<QueryOutcome> {
  const policy = checkReadOnlySql(input);
  if (!policy.ok) return { ok: false, kind: "blocked", message: policy.reason, line: policy.line };

  const limit = (LIMITS as readonly number[]).includes(limitIn) ? limitIn : DEFAULT_LIMIT;
  const started = Date.now();
  const workerPath = path.join(process.cwd(), "scripts", "db-query-worker.cjs");

  return new Promise<QueryOutcome>((resolve) => {
    let settled = false;
    const worker = new Worker(workerPath, {
      workerData: { dbPath: DB_PATH, sql: policy.sql, limit, masked: [...MASKED_COLUMNS] },
      resourceLimits: { maxOldGenerationSizeMb: 256 }
    });
    const finish = (o: QueryOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      void worker.terminate();
      resolve(o);
    };
    const timer = setTimeout(
      () => finish({ ok: false, kind: "timeout", message: `The query ran longer than ${TIMEOUT_MS / 1000} seconds and was stopped.`, durationMs: Date.now() - started }),
      TIMEOUT_MS
    );
    const onAbort = () => finish({ ok: false, kind: "cancelled", message: "Query cancelled.", durationMs: Date.now() - started });
    if (signal?.aborted) return onAbort();
    signal?.addEventListener("abort", onAbort);

    worker.once("message", (m: { ok: boolean; message?: string; columns?: string[]; rows?: unknown[][]; truncated?: boolean; durationMs?: number }) => {
      if (m.ok) {
        finish({ ok: true, columns: m.columns!, rows: m.rows!, truncated: !!m.truncated, durationMs: m.durationMs!, limit });
      } else {
        const message = (m.message ?? "Query failed.").replace(/^SqliteError:\s*/, "");
        finish({ ok: false, kind: "error", message, ...locateError(policy.sql, message), durationMs: Date.now() - started });
      }
    });
    worker.once("error", (e) => finish({ ok: false, kind: "error", message: e.message.includes("memory") ? "The query used too much memory and was stopped." : "The query could not be run.", durationMs: Date.now() - started }));
  });
}
