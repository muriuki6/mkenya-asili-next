// Split out from lib/auth.ts so Edge Middleware can import just the cookie
// name without pulling in "server-only" + better-sqlite3 (Node-only).
export const SESSION_COOKIE = "ma_session";
