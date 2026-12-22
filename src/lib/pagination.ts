/**
 * A page number from a query string.
 *
 * "?page=99999999999999999999" is a perfectly good number to JavaScript and an
 * impossible row offset to the database, which answers with an error. Anything that
 * is not a whole number of at least 1 is page 1, and nothing goes past `max`.
 */
export function parsePage(value: string | string[] | null | undefined, max = 10_000): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const n = Math.floor(Number(raw ?? "1"));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, max);
}
