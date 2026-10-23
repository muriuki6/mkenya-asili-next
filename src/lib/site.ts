/**
 * Facts about the business that appear on public pages.
 *
 * Every value comes from the environment and nothing is invented: a contact
 * detail or legal identity that has not been configured is simply not shown.
 * Fill these in `.env` before launch (see `.env.example`).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

const clean = (v: string | undefined) => (v && v.trim() ? v.trim() : undefined);

export const BUSINESS = {
  name: "Mkenya Asili",
  legalName: clean(process.env.NEXT_PUBLIC_BUSINESS_LEGAL_NAME),
  email: clean(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  phone: clean(process.env.NEXT_PUBLIC_CONTACT_PHONE),
  whatsapp: clean(process.env.NEXT_PUBLIC_CONTACT_WHATSAPP),
  address: clean(process.env.NEXT_PUBLIC_BUSINESS_ADDRESS)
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
