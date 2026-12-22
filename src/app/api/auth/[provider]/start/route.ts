import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, isConfigured, isProvider, newState, oauthOrigin, PROVIDER_LABEL } from "@/lib/oauth";
import { safeNext } from "@/lib/safe-redirect";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { provider: string } }) {
  const origin = oauthOrigin(req);
  const back = (msg: string) => NextResponse.redirect(`${origin}/login?${new URLSearchParams({ error: msg })}`);

  if (!isProvider(params.provider)) return back("Unknown sign-in method.");
  const p = params.provider;
  if (!isConfigured(p)) {
    console.warn(`[oauth] ${p} sign-in was tried but its keys are not set. See SOCIAL-LOGIN.md.`);
    return back(`${PROVIDER_LABEL[p]} sign-in isn't switched on for this site yet. Please use your email and password.`);
  }

  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const state = newState();
  const res = NextResponse.redirect(authorizeUrl(p, state, origin));
  // Apple returns by cross-site POST, so its cookie must be SameSite=None.
  res.cookies.set("ma_oauth", JSON.stringify({ state, next }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: p === "apple" && process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/api/auth",
    maxAge: 600
  });
  return res;
}
