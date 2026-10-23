/**
 * Retry a database operation that failed only because another writer held the
 * lock (SQLITE_BUSY). A local file database has no queue for concurrent write
 * transactions, so the loser must try again; the retried work re-reads state,
 * so compare-and-swap checks still decide who wins.
 */
export async function withBusyRetry<T>(fn: () => Promise<T>, attempts = 8): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      const msg = String((err as { message?: string })?.message ?? err);
      const code = String((err as { code?: string })?.code ?? "");
      if (!/SQLITE_BUSY|database is locked/i.test(code + " " + msg)) throw err;
      last = err;
      await new Promise((r) => setTimeout(r, 25 * (i + 1) + Math.random() * 25));
    }
  }
  throw last;
}
