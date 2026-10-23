import crypto from "node:crypto";
import { SignJWT, createRemoteJWKSet, jwtVerify, importPKCS8 } from "jose";

/**
 * Social sign-in (Google, Apple, Facebook) via the standard OAuth 2.0 / OIDC
 * authorization-code flow. A provider is "configured" only when its env vars
 * are present; otherwise its button explains that it isn't set up yet rather
 * than pretending to work.
 */
export type ProviderId = "google" | "apple" | "facebook";
export const PROVIDER_IDS: ProviderId[] = ["google", "apple", "facebook"];
export const PROVIDER_LABEL: Record<ProviderId, string> = {
  google: "Google",
  apple: "Apple",
  facebook: "Facebook"
};

export function isProvider(v: string): v is ProviderId {
  return (PROVIDER_IDS as string[]).includes(v);
}

export function isConfigured(p: ProviderId): boolean {
  const e = process.env;
  if (p === "google") return !!(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET);
  if (p === "facebook") return !!(e.FACEBOOK_APP_ID && e.FACEBOOK_APP_SECRET);
  return !!(e.APPLE_CLIENT_ID && e.APPLE_TEAM_ID && e.APPLE_KEY_ID && e.APPLE_PRIVATE_KEY);
}

export function siteUrl(reqOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  return configured || reqOrigin || "http://localhost:3000";
}

export function redirectUri(p: ProviderId, origin?: string): string {
  return `${siteUrl(origin)}/api/auth/${p}/callback`;
}

export function newState(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export function authorizeUrl(p: ProviderId, state: string, origin?: string): string {
  const redirect_uri = redirectUri(p, origin);
  if (p === "google") {
    return "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account"
    });
  }
  if (p === "facebook") {
    return "https://www.facebook.com/v19.0/dialog/oauth?" + new URLSearchParams({
      client_id: process.env.FACEBOOK_APP_ID!,
      redirect_uri,
      response_type: "code",
      scope: "email,public_profile",
      state
    });
  }
  return "https://appleid.apple.com/auth/authorize?" + new URLSearchParams({
    client_id: process.env.APPLE_CLIENT_ID!,
    redirect_uri,
    response_type: "code",
    response_mode: "form_post",
    scope: "name email",
    state
  });
}

export type SocialProfile = { email: string; name: string };

async function postForm(url: string, body: Record<string, string>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    cache: "no-store"
  });
  if (!res.ok) throw new Error(`Token exchange failed (${res.status})`);
  return (await res.json()) as Record<string, string>;
}

async function appleClientSecret(): Promise<string> {
  const key = await importPKCS8(process.env.APPLE_PRIVATE_KEY!.replace(/\\n/g, "\n"), "ES256");
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: process.env.APPLE_KEY_ID! })
    .setIssuer(process.env.APPLE_TEAM_ID!)
    .setAudience("https://appleid.apple.com")
    .setSubject(process.env.APPLE_CLIENT_ID!)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(key);
}

/** Exchanges the code and returns the provider-verified email, or throws. */
export async function fetchProfile(
  p: ProviderId,
  code: string,
  origin?: string,
  appleUserField?: string
): Promise<SocialProfile> {
  const redirect_uri = redirectUri(p, origin);

  if (p === "google") {
    const tok = await postForm("https://oauth2.googleapis.com/token", {
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri,
      grant_type: "authorization_code"
    });
    const res = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { authorization: `Bearer ${tok.access_token}` },
      cache: "no-store"
    });
    if (!res.ok) throw new Error("Could not read your Google profile.");
    const info = (await res.json()) as { email?: string; email_verified?: boolean; name?: string };
    if (!info.email || !info.email_verified) throw new Error("Your Google email isn't verified.");
    return { email: info.email.toLowerCase(), name: info.name || info.email.split("@")[0] };
  }

  if (p === "facebook") {
    const tokRes = await fetch(
      "https://graph.facebook.com/v19.0/oauth/access_token?" +
        new URLSearchParams({
          client_id: process.env.FACEBOOK_APP_ID!,
          client_secret: process.env.FACEBOOK_APP_SECRET!,
          redirect_uri,
          code
        }),
      { cache: "no-store" }
    );
    if (!tokRes.ok) throw new Error("Facebook sign-in failed.");
    const tok = (await tokRes.json()) as { access_token: string };
    const res = await fetch(
      "https://graph.facebook.com/v19.0/me?" +
        new URLSearchParams({ fields: "id,name,email", access_token: tok.access_token }),
      { cache: "no-store" }
    );
    if (!res.ok) throw new Error("Could not read your Facebook profile.");
    const info = (await res.json()) as { email?: string; name?: string };
    if (!info.email) throw new Error("Facebook did not share an email address. Use email sign-in instead.");
    return { email: info.email.toLowerCase(), name: info.name || info.email.split("@")[0] };
  }

  const tok = await postForm("https://appleid.apple.com/auth/token", {
    code,
    client_id: process.env.APPLE_CLIENT_ID!,
    client_secret: await appleClientSecret(),
    redirect_uri,
    grant_type: "authorization_code"
  });
  const { payload } = await jwtVerify(
    tok.id_token,
    createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys")),
    { issuer: "https://appleid.apple.com", audience: process.env.APPLE_CLIENT_ID! }
  );
  const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  const verified = payload.email_verified === true || payload.email_verified === "true";
  if (!email || !verified) throw new Error("Apple did not share a verified email address.");
  let name = email.split("@")[0];
  try {
    const u = appleUserField ? (JSON.parse(appleUserField) as { name?: { firstName?: string; lastName?: string } }) : null;
    const full = [u?.name?.firstName, u?.name?.lastName].filter(Boolean).join(" ");
    if (full) name = full;
  } catch {
    /* name is only sent the first time */
  }
  return { email, name };
}
