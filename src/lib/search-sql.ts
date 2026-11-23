import { sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";

/**
 * `col LIKE pattern ESCAPE '\'`. The pattern must come from `containsPattern`
 * in `search-query.ts`, which escapes `%`, `_` and `\` so that what a visitor
 * types is matched literally.
 *
 * Kept apart from `search-query.ts` so that file stays free of drizzle and can
 * be imported by client components.
 */
export function likeEsc(col: SQLiteColumn, pattern: string): SQL {
  return sql`${col} like ${pattern} escape '\\'`;
}
