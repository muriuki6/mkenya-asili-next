import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken } from "@/lib/jwt";
import { SESSION_COOKIE } from "@/lib/auth-constants";

// Middleware runs on the Edge runtime, which cannot load better-sqlite3, so
// this only checks the JWT's signature/expiry/role claim (fast, no DB
// round-trip). Every protected Server Component and Server Action also
// calls requireUser()/requireRole() from src/lib/guard.ts, which re-checks
// against the sessions table — that second check is the authoritative one
// (it's what makes logout / revocation actually take effect), this
// middleware only exists so an unauthenticated visitor is redirected before
// any page code runs.

const ADMIN_ONLY = ["/admin"];
const ARTISAN_OR_ADMIN = ["/artisan"];
const ANY_USER = ["/account", "/checkout"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const payload = token ? await verifySessionToken(token) : null;

  const needsAdmin = ADMIN_ONLY.some((p) => pathname.startsWith(p));
  const needsArtisan = ARTISAN_OR_ADMIN.some((p) => pathname.startsWith(p));
  const needsAny = ANY_USER.some((p) => pathname.startsWith(p));

  if ((needsAdmin || needsArtisan || needsAny) && !payload) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (needsAdmin && payload?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (needsArtisan && !["ARTISAN", "ADMIN"].includes(payload?.role ?? "")) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (
    (pathname === "/login" || pathname === "/register") &&
    payload
  ) {
    return NextResponse.redirect(new URL("/account", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/artisan/:path*", "/account/:path*", "/checkout/:path*", "/login", "/register"]
};
