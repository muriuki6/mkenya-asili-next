/** Consent is stored in this browser only (localStorage). Essential cookies need none. */
export const CONSENT_KEY = "ma_consent_v1";
export type Consent = { analytics: boolean; at: string };

export function readConsent(): Consent | null {
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Consent;
    return typeof v.analytics === "boolean" ? v : null;
  } catch {
    return null;
  }
}

export function writeConsent(analytics: boolean) {
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics, at: new Date().toISOString() } satisfies Consent));
  } catch {
    /* storage blocked: the choice simply applies to this page view */
  }
  window.dispatchEvent(new CustomEvent("ma:consent", { detail: { analytics } }));
}

export const OPEN_EVENT = "ma:consent-open";
