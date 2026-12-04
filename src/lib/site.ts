/**
 * Facts about the business that appear on public pages.
 *
 * Every value comes from the environment and nothing is invented: a contact
 * detail or legal identity that has not been configured is simply not shown.
 * Fill these in `.env` before launch (see `.env.example`).
 */
export const LOCAL_SITE_URL = "http://localhost:3000";

export type SiteUrlSource = "environment" | "vercel-production" | "request" | "vercel-deployment" | "fallback";

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/** True for local and private-looking hosts that normally serve plain HTTP. */
export function isLocalHost(hostWithPort: string): boolean {
  const host = hostWithPort.trim().toLowerCase().replace(/:\d{1,5}$/, "").replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "::1" || host.endsWith(".local") || host.endsWith(".localhost") || IPV4.test(host);
}

/** Normalize configured URLs or bare domains to an HTTP(S) origin. */
export function normalizeSiteUrl(input: string | null | undefined): string | null {
  let value = (input ?? "").trim();
  if (!value) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    const hostPart = value.split(/[/?#]/)[0];
    value = `${isLocalHost(hostPart) ? "http" : "https"}://${value}`;
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if ((url.protocol !== "http:" && url.protocol !== "https:") || !url.hostname || url.username || url.password) return null;
  return url.origin;
}

/** Build an origin from validated request forwarding or Host headers. */
export function siteUrlFromHeaders(get: (name: string) => string | null | undefined): string | null {
  const host = (get("x-forwarded-host") ?? get("host") ?? "").split(",")[0].trim().toLowerCase();
  if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:\d{1,5})?$/.test(host)) return null;
  const proto = (get("x-forwarded-proto") ?? "").split(",")[0].trim().toLowerCase();
  const scheme = proto === "http" || proto === "https" ? proto : isLocalHost(host) ? "http" : "https";
  return `${scheme}://${host}`;
}

type EnvLike = Record<string, string | undefined>;

/** Resolve the public site origin at request time, with Vercel production taking precedence over request hosts. */
export function resolveSiteUrl(input: {
  env?: EnvLike;
  headers?: ((name: string) => string | null | undefined) | null;
}): { url: string; source: SiteUrlSource } {
  const env = input.env ?? {};
  const fromRequest = input.headers ? siteUrlFromHeaders(input.headers) : null;
  const requestIsLive = Boolean(fromRequest && !isLocalHost(new URL(fromRequest).host));
  const usable = (url: string | null) => (url && !(requestIsLive && isLocalHost(new URL(url).host)) ? url : null);

  const fromEnv = usable(normalizeSiteUrl(env.SITE_URL)) ?? usable(normalizeSiteUrl(env.NEXT_PUBLIC_SITE_URL));
  if (fromEnv) return { url: fromEnv, source: "environment" };

  const fromProduction = normalizeSiteUrl(env.VERCEL_PROJECT_PRODUCTION_URL);
  if (fromProduction) return { url: fromProduction, source: "vercel-production" };

  if (fromRequest) return { url: fromRequest, source: "request" };

  const fromDeployment = normalizeSiteUrl(env.VERCEL_URL);
  if (fromDeployment) return { url: fromDeployment, source: "vercel-deployment" };

  return { url: LOCAL_SITE_URL, source: "fallback" };
}

/** Header-free URL for metadata generated without a request context. */
export function staticSiteUrl(): string {
  return resolveSiteUrl({ env: process.env }).url;
}

const clean = (v: string | undefined) => (v && v.trim() ? v.trim() : undefined);

export const BUSINESS = {
  name: "Mkenya Asili",
  legalName: clean(process.env.NEXT_PUBLIC_BUSINESS_LEGAL_NAME),
  email: clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  phone: clean(process.env.NEXT_PUBLIC_CONTACT_PHONE),
  whatsapp: clean(process.env.NEXT_PUBLIC_CONTACT_WHATSAPP),
  address: clean(process.env.NEXT_PUBLIC_BUSINESS_ADDRESS)
} as const;

/** An optional public profile link. Only a well-formed http(s) address is kept; anything else is dropped. */
const profileUrl = (v: string | undefined) => {
  const c = clean(v);
  if (!c) return undefined;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(c) ? c : `https://${c}`);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Social profiles, shown in the footer only when set. Nothing is invented: with
 * none configured, no social icon appears.
 */
export const SOCIAL = {
  instagram: profileUrl(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM),
  facebook: profileUrl(process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK),
  x: profileUrl(process.env.NEXT_PUBLIC_SOCIAL_X),
  tiktok: profileUrl(process.env.NEXT_PUBLIC_SOCIAL_TIKTOK),
  youtube: profileUrl(process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE)
} as const;

export const hasContactDetails = Boolean(BUSINESS.email || BUSINESS.phone || BUSINESS.whatsapp || BUSINESS.address);

/** Optional analytics. Nothing loads unless one of these is set AND the visitor consents. */
export const ANALYTICS = {
  gaId: clean(process.env.NEXT_PUBLIC_GA_ID),
  plausibleDomain: clean(process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN)
} as const;

export const hasOptionalScripts = Boolean(ANALYTICS.gaId || ANALYTICS.plausibleDomain);

/** Date the legal pages were last edited. Change it whenever their text changes. */
export const LEGAL_UPDATED = "16 October 2026";
