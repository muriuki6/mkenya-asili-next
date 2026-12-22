import crypto from "node:crypto";
import { SignJWT, createRemoteJWKSet, jwtVerify, importPKCS8 } from "jose";
import { resolveSiteUrl } from "@/lib/site";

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

/** Facebook's Graph API path prefix. Unversioned calls use the oldest version Meta still serves, which never expires under us. */
function fbVersion(): string {
  const v = process.env.FACEBOOK_GRAPH_VERSION?.trim();
  return v ? `/${v.replace(/^\//, "")}` : "";
}

export function isProvider(v: string): v is ProviderId {
  return (PROVIDER_IDS as string[]).includes(v);
}

export function isConfigured(p: ProviderId): boolean {
  const e = process.env;
  if (p === "google") return !!(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET);
  if (p === "facebook") return !!(e.FACEBOOK_APP_ID && e.FACEBOOK_APP_SECRET);
  return !!(e.APPLE_CLIENT_ID && e.APPLE_TEAM_ID && e.APPLE_KEY_ID && e.APPLE_PRIVATE_KEY);
}

/**
 * The public address of this site, which the provider will send people back to.
 * It must be identical when the sign-in starts and when the code is exchanged, and
 * it must match what is registered in the provider's console, character for character.
 * Configured address first; otherwise what the proxy says the request was for.
 */
export function oauthOrigin(req: Request): string {
  return resolveSiteUrl({ env: process.env, headers: (n) => req.headers.get(n) }).url.replace(/\/+$/, "");
}

export function siteUrl(origin?: string): string {
  return (origin ?? "http://localhost:3000").replace(/\/+$/, "");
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
    return `https://www.facebook.com${fbVersion()}/dialog/oauth?` + new URLSearchParams({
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

/**
 * A sign-in failure the person can act on. The provider's own error code is the
 * most useful clue ("redirect_uri_mismatch", "invalid_client"), so it is shown and
 * logged; secrets never appear in either.
 */
export class SocialSignInError extends Error {}

export function explain(provider: ProviderId, code: string): string {
  const name = PROVIDER_LABEL[provider];
  const setup = `${name} sign-in isn't set up correctly on this site yet`;
  if (code === "redirect_uri_mismatch" || code === "invalid_redirect_uri") return `${setup}: the return address registered with ${name} doesn't match this site (${code}).`;
  if (code === "invalid_client" || code === "unauthorized_client") return `${setup}: ${name} rejected the site's keys (${code}).`;
  if (code === "invalid_grant") return "That sign-in link has already been used or has expired. Please try again.";
  return `${name} sign-in failed${code ? ` (${code})` : ""}. Please try again, or use your email and password.`;
}

async function providerCode(res: Response): Promise<string> {
  const text = await res.text().catch(() => "");
  try {
    const j = JSON.parse(text) as { error?: string | { type?: string; code?: number; message?: string }; error_description?: string };
    if (typeof j.error === "string") return j.error;
    if (j.error && typeof j.error === "object") return String(j.error.type ?? j.error.code ?? "error");
  } catch {
    /* not JSON */
  }
  return `http_${res.status}`;
}

async function postForm(provider: ProviderId, url: string, body: Record<string, string>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams(body),
    cache: "no-store"
  });
  if (!res.ok) {
    const code = await providerCode(res);
    console.error(`[oauth] ${provider} token exchange refused: ${code} (HTTP ${res.status})`);
    throw new SocialSignInError(explain(provider, code));
  }
  return (await res.json()) as Record<string, string>;
}

async function appleClientSecret(): Promise<string> {
  const pem = process.env.APPLE_PRIVATE_KEY!.trim().replace(/^["']|["']$/g, "").replace(/\\n/g, "\n");
  const key = await importPKCS8(pem, "ES256");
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
    const tok = await postForm("google", "https://oauth2.googleapis.com/token", {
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
    if (!res.ok) {
      console.error(`[oauth] google userinfo refused (HTTP ${res.status})`);
      throw new SocialSignInError("Google signed you in but didn't share your profile. Please try again.");
    }
    const info = (await res.json()) as { email?: string; email_verified?: boolean; name?: string };
    if (!info.email || !info.email_verified) throw new SocialSignInError("Your Google email isn't verified.");
    return { email: info.email.toLowerCase(), name: info.name || info.email.split("@")[0] };
  }

  if (p === "facebook") {
    const tokRes = await fetch(
      `https://graph.facebook.com${fbVersion()}/oauth/access_token?` +
        new URLSearchParams({
          client_id: process.env.FACEBOOK_APP_ID!,
          client_secret: process.env.FACEBOOK_APP_SECRET!,
          redirect_uri,
          code
        }),
      { cache: "no-store" }
    );
    if (!tokRes.ok) {
      const code = await providerCode(tokRes);
      console.error(`[oauth] facebook token exchange refused: ${code} (HTTP ${tokRes.status})`);
      throw new SocialSignInError(explain("facebook", code));
    }
    const tok = (await tokRes.json()) as { access_token: string };
    const res = await fetch(
      `https://graph.facebook.com${fbVersion()}/me?` +
        new URLSearchParams({ fields: "id,name,email", access_token: tok.access_token }),
      { cache: "no-store" }
    );
    if (!res.ok) {
      console.error(`[oauth] facebook profile refused (HTTP ${res.status})`);
      throw new SocialSignInError("Facebook signed you in but didn't share your profile. Please try again.");
    }
    const info = (await res.json()) as { email?: string; name?: string };
    if (!info.email) throw new SocialSignInError("Facebook did not share an email address. Use email sign-in instead.");
    return { email: info.email.toLowerCase(), name: info.name || info.email.split("@")[0] };
  }

  const tok = await postForm("apple", "https://appleid.apple.com/auth/token", {
    code,
    client_id: process.env.APPLE_CLIENT_ID!,
    client_secret: await appleClientSecret(),
    redirect_uri,
    grant_type: "authorization_code"
  });
  let payload;
  try {
    ({ payload } = await jwtVerify(
      tok.id_token,
      createRemoteJWKSet(new URL("https://appleid.apple.com/auth/keys")),
      { issuer: "https://appleid.apple.com", audience: process.env.APPLE_CLIENT_ID! }
    ));
  } catch (err) {
    console.error("[oauth] apple id_token could not be verified:", err instanceof Error ? err.message : err);
    throw new SocialSignInError("Apple sign-in could not be verified. Please try again.");
  }
  const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  const verified = payload.email_verified === true || payload.email_verified === "true";
  if (!email || !verified) throw new SocialSignInError("Apple did not share a verified email address.");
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
