import type { Currency } from "./money";

/**
 * Card (and mobile-money) payments through Pesapal's hosted checkout. Card
 * numbers are entered on Pesapal's page, never on this site, so this site stays
 * outside PCI card-data scope (SAQ A). Pesapal API v3; endpoints below follow
 * its public docs and must be confirmed against your Pesapal account when you
 * receive credentials.
 *
 *   sandbox    https://cybqa.pesapal.com/pesapalv3
 *   production https://pay.pesapal.com/v3
 */
export type PesapalConfig = { env: "sandbox" | "production"; consumerKey: string; consumerSecret: string; ipnId: string; callbackUrl: string };

const BASES = { sandbox: "https://cybqa.pesapal.com/pesapalv3", production: "https://pay.pesapal.com/v3" } as const;

export function pesapalConfigFromEnv(env: NodeJS.ProcessEnv = process.env): PesapalConfig | null {
  const { PESAPAL_CONSUMER_KEY: k, PESAPAL_CONSUMER_SECRET: s, PESAPAL_IPN_ID: i, PESAPAL_CALLBACK_URL: c } = env;
  if (!k || !s || !i || !c) return null; // awaiting credentials
  return { env: env.PESAPAL_ENV === "production" ? "production" : "sandbox", consumerKey: k, consumerSecret: s, ipnId: i, callbackUrl: c };
}

type Fetch = typeof fetch;

async function token(cfg: PesapalConfig, f: Fetch): Promise<string> {
  const res = await f(`${BASES[cfg.env]}/api/Auth/RequestToken`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ consumer_key: cfg.consumerKey, consumer_secret: cfg.consumerSecret }),
    cache: "no-store"
  });
  const j = (await res.json().catch(() => ({}))) as { token?: string };
  if (!res.ok || !j.token) throw new Error(`Pesapal authorisation failed (${res.status})`);
  return j.token;
}

export type PesapalOrder = { merchantReference: string; amountMinor: number; currency: Currency; description: string; email: string; phone?: string; firstName?: string };

export async function submitOrder(cfg: PesapalConfig, o: PesapalOrder, f: Fetch = fetch): Promise<{ orderTrackingId: string; redirectUrl: string }> {
  const t = await token(cfg, f);
  const res = await f(`${BASES[cfg.env]}/api/Transactions/SubmitOrderRequest`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${t}` },
    cache: "no-store",
    body: JSON.stringify({
      id: o.merchantReference,
      currency: o.currency,
      amount: o.amountMinor / 100,
      description: o.description.slice(0, 100),
      callback_url: cfg.callbackUrl,
      notification_id: cfg.ipnId,
      billing_address: { email_address: o.email, phone_number: o.phone ?? "", first_name: o.firstName ?? "" }
    })
  });
  const j = (await res.json().catch(() => ({}))) as { order_tracking_id?: string; redirect_url?: string; error?: unknown };
  if (!res.ok || !j.order_tracking_id || !j.redirect_url) throw new Error(`Pesapal did not accept the order (${res.status})`);
  return { orderTrackingId: j.order_tracking_id, redirectUrl: j.redirect_url };
}

export type PesapalStatus = { state: "succeeded" | "failed" | "pending" | "cancelled"; amountMinor?: number; currency?: string; reference?: string; confirmation?: string };

/** The only trusted source of truth: ask Pesapal server-to-server. The IPN/redirect only says "go and look". */
export async function getStatus(cfg: PesapalConfig, orderTrackingId: string, f: Fetch = fetch): Promise<PesapalStatus> {
  const t = await token(cfg, f);
  const res = await f(`${BASES[cfg.env]}/api/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(orderTrackingId)}`, {
    headers: { Accept: "application/json", Authorization: `Bearer ${t}` },
    cache: "no-store"
  });
  const j = (await res.json().catch(() => ({}))) as { payment_status_description?: string; amount?: number; currency?: string; merchant_reference?: string; confirmation_code?: string };
  if (!res.ok) throw new Error(`Pesapal status check failed (${res.status})`);
  const d = (j.payment_status_description ?? "").toLowerCase();
  const state = d === "completed" ? "succeeded" : d === "failed" || d === "invalid" ? "failed" : d === "reversed" ? "cancelled" : "pending";
  return { state, amountMinor: typeof j.amount === "number" ? Math.round(j.amount * 100) : undefined, currency: j.currency, reference: j.merchant_reference, confirmation: j.confirmation_code };
}
