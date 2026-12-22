/**
 * A return address that came from a form field or a query string is only ever
 * followed if it is a plain path on this site.
 *
 * "starts with /" is not enough: "//evil.example" and "/\evil.example" both
 * start with a slash, and a browser treats them as another host. This accepts a
 * single leading slash followed by anything except a second slash or a
 * backslash, and nothing containing a control character.
 */
export function safeNext(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string") return fallback;
  const v = value.trim();
  if (!v || v.length > 512) return fallback;
  if (!/^\/(?![/\\])/.test(v)) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(v)) return fallback;
  return v;
}
