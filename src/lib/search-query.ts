/**
 * Cleaning for anything a visitor types into the search box.
 *
 * Kept free of database and server-only imports so it can be unit-tested on its
 * own and shared by the search page, the suggestion route and the client panel.
 */

/** Longest query we accept. Anything longer is cut, not rejected. */
export const MAX_QUERY_LENGTH = 80;

/** Suggestions start at two characters; one letter matches half the catalogue. */
export const MIN_SUGGEST_LENGTH = 2;

/**
 * A trimmed, single-spaced, length-capped query with control characters
 * removed. Non-strings (a repeated `?q=` can arrive as an array) become "".
 */
export function cleanQuery(input: unknown): string {
  const raw = Array.isArray(input) ? input[0] : input;
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);
}

/**
 * Makes `%`, `_` and the escape character itself literal inside a SQL `LIKE`
 * pattern, so that typing "%" finds a percent sign instead of everything. Use
 * with `ESCAPE '\'`.
 */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** The `%term%` pattern for a "contains" match, escaped. */
export function containsPattern(term: string): string {
  return `%${escapeLike(term)}%`;
}
