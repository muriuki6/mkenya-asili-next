import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { createSession, hashPassword } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/cart-actions";
import { fetchProfile, isConfigured, isProvider, siteUrl } from "@/lib/oauth";
import crypto from "node:crypto";

export const dynamic = "force-dynamic";

async function handle(
  req: NextRequest,
  provider: string,
  q: { code?: string; state?: string; error?: string; user?: string }
) {
  const origin = siteUrl(req.nextUrl.origin);
  const go = (path: string) => NextResponse.redirect(`${origin}${path}`, 303);
  const fail = (msg: string) => go(`/login?${new URLSearchParams({ error: msg })}`);

  if (!isProvider(provider) || !isConfigured(provider)) return fail("That sign-in method isn't available.");
  if (q.error || !q.code) return fail("Sign-in was cancelled.");

  let saved: { state: string; next: string } | null = null;
  try {
    saved = JSON.parse(req.cookies.get("ma_oauth")?.value ?? "null");
  } catch {
    saved = null;
  }
  if (!saved || !q.state || saved.state !== q.state) {
    return fail("Your sign-in session expired. Please try again.");
  }

  let profile;
  try {
    profile = await fetchProfile(provider, q.code, req.nextUrl.origin, q.user);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Sign-in failed. Please try again.");
  }

  const [existing] = await db.select().from(users).where(eq(users.email, profile.email)).limit(1);
  let userId: string;
  let role: "CUSTOMER" | "ARTISAN" | "ADMIN";
  if (existing) {
    if (existing.status === "SUSPENDED" || existing.status === "DEACTIVATED") {
      return fail("This account can't sign in. Please contact us.");
    }
    if (existing.role === "ADMIN") {
      return fail("Admin accounts must sign in with email and password.");
    }
    userId = existing.id;
    role = existing.role as typeof role;
  } else {
    // passwordHash is NOT NULL; a random secret nobody knows makes the
    // account social-only until the person uses "Forgot your password?".
    const passwordHash = await hashPassword(crypto.randomBytes(32).toString("hex"));
    const [created] = await db
      .insert(users)
      .values({ name: profile.name, email: profile.email, passwordHash, role: "CUSTOMER", isVerified: true })
      .returning({ id: users.id });
    userId = created.id;
    role = "CUSTOMER";
  }

  await createSession(userId, role);
  await mergeGuestCart(userId);
  const res = go(saved.next);
  res.cookies.delete({ name: "ma_oauth", path: "/api/auth" });
  return res;
}

export async function GET(req: NextRequest, { params }: { params: { provider: string } }) {
  const sp = req.nextUrl.searchParams;
  return handle(req, params.provider, {
    code: sp.get("code") ?? undefined,
    state: sp.get("state") ?? undefined,
    error: sp.get("error") ?? undefined
  });
}

// Apple posts the result back (response_mode=form_post).
export async function POST(req: NextRequest, { params }: { params: { provider: string } }) {
  const f = await req.formData();
  const s = (k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : undefined);
  return handle(req, params.provider, { code: s("code"), state: s("state"), error: s("error"), user: s("user") });
}
