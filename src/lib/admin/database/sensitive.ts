/**
 * What the database tools never show.
 *
 * The explorer, the SQL console and every export run through these rules, so a
 * credential cannot be read out of the browser even by someone who is allowed
 * into the database area. This is defence in depth, not the only control: the
 * console's connection is read-only and only SUPER_ADMIN holds the permission.
 */

/** Column names whose values are replaced with a mask wherever they appear. */
export const MASKED_COLUMNS: ReadonlySet<string> = new Set([
  "password_hash",
  "token_hash",
  "token",
  "secret",
  "api_key",
  "refresh_token"
]);

/**
 * Identifiers a console query may not mention. Aliasing a masked column
 * (`select password_hash as x`) would defeat masking by name, so the identifiers
 * themselves are refused rather than relying on the output column's label.
 */
export const BLOCKED_IDENTIFIERS = ["password_hash", "token_hash", "password_resets", "sessions"] as const;

export const MASK = "•••••• (hidden)";

export function isMaskedColumn(name: string): boolean {
  return MASKED_COLUMNS.has(name.toLowerCase());
}

/** Whole tables the explorer will list and describe but whose rows it will not page through. */
export const ROWLESS_TABLES: ReadonlySet<string> = new Set(["sessions", "password_resets"]);

/** Long text (an embedded avatar, a document body) is shortened for display. */
export function displayCell(value: unknown, max = 240): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "object") return "[binary]";
  const s = String(value);
  return s.length > max ? `${s.slice(0, max)}… (${s.length} characters)` : s;
}
