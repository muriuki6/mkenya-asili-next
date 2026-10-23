import { mpesaWholeShillings } from "./money";
import { maskMsisdn, normaliseKenyanMsisdn } from "./phone";

/**
 * M-Pesa Express (Daraja STK Push). Server-side only; reads credentials from the
 * environment and never exposes them. The customer enters their PIN on their own
 * phone — this code never sees, asks for or stores a PIN.
 *
 * Sandbox:    https://sandbox.safaricom.co.ke
 * Production: https://api.safaricom.co.ke   (set MPESA_ENV=production only after Safaricom go-live)
 */
export type MpesaConfig = {
  env: "sandbox" | "production";
  consumerKey: string;
  consumerSecret: string;
  shortCode: string;
  passKey: string;
  callbackUrl: string;
  transactionType: "CustomerPayBillOnline" | "CustomerBuyGoodsOnline";
};

const BASES = { sandbox: "https://sandbox.safaricom.co.ke", production: "https://api.safaricom.co.ke" } as const;

export function mpesaConfigFromEnv(env: NodeJS.ProcessEnv = process.env): MpesaConfig | null {
  const { MPESA_CONSUMER_KEY: k, MPESA_CONSUMER_SECRET: s, MPESA_SHORTCODE: sc, MPESA_PASSKEY: pk, MPESA_CALLBACK_URL: cb } = env;
  if (!k || !s || !sc || !pk || !cb) return null; // awaiting credentials
  return {
    env: env.MPESA_ENV === "production" ? "production" : "sandbox", // never production by accident
    consumerKey: k,
    consumerSecret: s,
    shortCode: sc,
    passKey: pk,
    callbackUrl: cb,
    transactionType: env.MPESA_TRANSACTION_TYPE === "CustomerBuyGoodsOnline" ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline"
  };
}

/** YYYYMMDDHHMMSS in Nairobi time (UTC+3, no DST). */
export function darajaTimestamp(now = new Date()): string {
  const d = new Date(now.getTime() + 3 * 3600 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

export function darajaPassword(shortCode: string, passKey: string, timestamp: string): string {
  return Buffer.from(`${shortCode}${passKey}${timestamp}`).toString("base64");
}

type Fetch = typeof fetch;

export async function getAccessToken(cfg: MpesaConfig, f: Fetch = fetch): Promise<string> {
  const basic = Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`).toString("base64");
  const res = await f(`${BASES[cfg.env]}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${basic}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`M-Pesa authorisation failed (${res.status})`);
  const j = (await res.json()) as { access_token?: string };
  if (!j.access_token) throw new Error("M-Pesa authorisation returned no token");
  return j.access_token;
}

export type StkRequest = { amountMinorKes: number; phone: string; accountReference: string; description: string };
export type StkAccepted = { merchantRequestId: string; checkoutRequestId: string };

/** Ask Safaricom to prompt the customer's phone. "Accepted" means the prompt was sent, NOT that money moved. */
export async function stkPush(cfg: MpesaConfig, req: StkRequest, f: Fetch = fetch, now = new Date()): Promise<StkAccepted> {
  const msisdn = normaliseKenyanMsisdn(req.phone);
  if (!msisdn) throw new Error("That is not a valid Kenyan mobile number.");
  const amount = mpesaWholeShillings(req.amountMinorKes);
  const timestamp = darajaTimestamp(now);
  const token = await getAccessToken(cfg, f);
  const res = await f(`${BASES[cfg.env]}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      BusinessShortCode: cfg.shortCode,
      Password: darajaPassword(cfg.shortCode, cfg.passKey, timestamp),
      Timestamp: timestamp,
      TransactionType: cfg.transactionType,
      Amount: amount,
      PartyA: msisdn,
      PartyB: cfg.shortCode,
      PhoneNumber: msisdn,
      CallBackURL: cfg.callbackUrl,
      AccountReference: req.accountReference.slice(0, 12),
      TransactionDesc: req.description.slice(0, 13)
    })
  });
  const j = (await res.json().catch(() => ({}))) as { ResponseCode?: string; MerchantRequestID?: string; CheckoutRequestID?: string; errorMessage?: string; ResponseDescription?: string };
  if (!res.ok || j.ResponseCode !== "0" || !j.CheckoutRequestID || !j.MerchantRequestID) {
    throw new Error(`M-Pesa did not accept the request for ${maskMsisdn(msisdn)}: ${j.errorMessage ?? j.ResponseDescription ?? res.status}`);
  }
  return { merchantRequestId: j.MerchantRequestID, checkoutRequestId: j.CheckoutRequestID };
}

export type StkOutcome = { state: "succeeded" | "failed" | "cancelled" | "pending"; resultCode: number | null; description: string };

/** Map a Daraja ResultCode. 0 = success; 1032 = customer cancelled; others are failures. */
export function classifyResult(code: number): StkOutcome["state"] {
  if (code === 0) return "succeeded";
  if (code === 1032) return "cancelled";
  return "failed";
}

/**
 * Ask Safaricom for the real state of a request. This — not the callback body,
 * not a redirect — is what the service trusts before it records a payment as
 * successful. While the customer has not yet acted Daraja answers with an error
 * body, which is reported as "pending".
 */
export async function stkQuery(cfg: MpesaConfig, checkoutRequestId: string, f: Fetch = fetch, now = new Date()): Promise<StkOutcome> {
  const timestamp = darajaTimestamp(now);
  const token = await getAccessToken(cfg, f);
  const res = await f(`${BASES[cfg.env]}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ BusinessShortCode: cfg.shortCode, Password: darajaPassword(cfg.shortCode, cfg.passKey, timestamp), Timestamp: timestamp, CheckoutRequestID: checkoutRequestId })
  });
  const j = (await res.json().catch(() => ({}))) as { ResultCode?: string | number; ResultDesc?: string };
  if (!res.ok || j.ResultCode === undefined) return { state: "pending", resultCode: null, description: j.ResultDesc ?? "No result yet" };
  const code = Number(j.ResultCode);
  return { state: classifyResult(code), resultCode: code, description: j.ResultDesc ?? "" };
}

export type ParsedCallback = {
  merchantRequestId: string;
  checkoutRequestId: string;
  resultCode: number;
  resultDesc: string;
  /** Only present on success. */
  receipt?: string;
  amount?: number;
  phone?: string;
};

/**
 * Validate the shape of a callback body. A callback is a CLAIM from the
 * network, not proof: Daraja does not sign it. The service must treat it only
 * as a prompt to run `stkQuery`, and must match amount and request id against
 * its own record.
 */
export function parseStkCallback(body: unknown): ParsedCallback | null {
  const cb = (body as { Body?: { stkCallback?: Record<string, unknown> } } | null)?.Body?.stkCallback;
  if (!cb || typeof cb !== "object") return null;
  const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc } = cb as Record<string, unknown>;
  if (typeof MerchantRequestID !== "string" || typeof CheckoutRequestID !== "string" || typeof ResultCode !== "number") return null;
  const out: ParsedCallback = { merchantRequestId: MerchantRequestID, checkoutRequestId: CheckoutRequestID, resultCode: ResultCode, resultDesc: typeof ResultDesc === "string" ? ResultDesc : "" };
  const items = ((cb.CallbackMetadata as { Item?: { Name: string; Value?: unknown }[] } | undefined)?.Item) ?? [];
  for (const it of items) {
    if (it.Name === "MpesaReceiptNumber" && typeof it.Value === "string") out.receipt = it.Value;
    if (it.Name === "Amount" && typeof it.Value === "number") out.amount = it.Value;
    if (it.Name === "PhoneNumber") out.phone = String(it.Value);
  }
  return out;
}

/** The callback URL carries a long random secret segment; compare in constant time. */
export function callbackSecretOk(provided: string, expected: string): boolean {
  if (!expected || provided.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
