import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, isConfigured, isProvider, newState, PROVIDER_LABEL, siteUrl } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { provider: string } }) {
  const origin = siteUrl(req.nextUrl.origin);
  const back = (msg: string) => NextResponse.redirect(`${origin}/login?${new URLSearchParams({ error: msg })}`);

  if (!isProvider(params.provider)) return back("Unknown sign-in method.");
  const p = params.provider;
  if (!isConfigured(p)) {
    return back(`${PROVIDER_LABEL[p]} sign-in isn't set up on this site yet. Use your email and password.`);
  }

  const next = req.nextUrl.searchParams.get("next") ?? "/account";
  const state = newState();
  const res = NextResponse.redirect(authorizeUrl(p, state, req.nextUrl.origin));
  // Apple returns by cross-site POST, so its cookie must be SameSite=None.
  res.cookies.set("ma_oauth", JSON.stringify({ state, next: next.startsWith("/") && !next.startsWith("//") ? next : "/account" }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: p === "apple" && process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/api/auth",
    maxAge: 600
  });
  return res;
}
