import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { normaliseKenyanMsisdn, maskMsisdn } from "../src/lib/payments/phone";
import { mpesaWholeShillings, toMinor, usdMinorToKesMinor } from "../src/lib/payments/money";
import { canTransition, assertTransition } from "../src/lib/payments/status";
import { darajaPassword, darajaTimestamp, parseStkCallback, classifyResult, stkPush, stkQuery, mpesaConfigFromEnv, callbackSecretOk, type MpesaConfig } from "../src/lib/payments/mpesa";
import { settle, type PaymentStore, type PaymentRecord } from "../src/lib/payments/settle";
import { getStatus, submitOrder, pesapalConfigFromEnv, type PesapalConfig } from "../src/lib/payments/pesapal";

describe("phone numbers", () => {
  const ok: [string, string][] = [["0712345678", "254712345678"], ["0112345678", "254112345678"], ["+254 712 345 678", "254712345678"], ["254712345678", "254712345678"], ["712345678", "254712345678"], ["0712-345-678", "254712345678"], ["00254712345678", "254712345678"]];
  for (const [i, o] of ok) test(`${i} → ${o}`, () => assert.equal(normaliseKenyanMsisdn(i), o));
  for (const bad of ["", "12345", "0812345678", "+255712345678", "07123456789", "abc", "071234567"]) test(`rejects ${bad || "(empty)"}`, () => assert.equal(normaliseKenyanMsisdn(bad), null));
  test("masking hides the middle", () => assert.equal(maskMsisdn("254712345678"), "2547••••5678"));
});

describe("amounts", () => {
  test("whole shillings round UP", () => { assert.equal(mpesaWholeShillings(12345), 124); assert.equal(mpesaWholeShillings(12300), 123); });
  test("minor units are integers", () => { assert.equal(toMinor(19.99), 1999); assert.equal(usdMinorToKesMinor(1000, 129.5), 129500); });
  test("rejects nonsense", () => { assert.throws(() => mpesaWholeShillings(0)); assert.throws(() => toMinor(-1)); assert.throws(() => usdMinorToKesMinor(1, 0)); });
});

describe("payment status machine", () => {
  test("a failed payment can never become successful", () => { for (const s of ["FAILED", "CANCELLED", "EXPIRED"] as const) assert.equal(canTransition(s, "SUCCEEDED"), false); });
  test("assertTransition throws on illegal moves", () => assert.throws(() => assertTransition("FAILED", "SUCCEEDED")));
  test("pending can succeed", () => assert.equal(canTransition("PENDING", "SUCCEEDED"), true));
  test("initiated cannot jump straight to succeeded", () => assert.equal(canTransition("INITIATED", "SUCCEEDED"), false));
});

const cfg: MpesaConfig = { env: "sandbox", consumerKey: "k", consumerSecret: "s", shortCode: "174379", passKey: "pk", callbackUrl: "https://x.test/cb/secret", transactionType: "CustomerPayBillOnline" };

describe("M-Pesa (Daraja)", () => {
  test("password is base64(shortcode+passkey+timestamp)", () => assert.equal(darajaPassword("174379", "pk", "20261016120000"), Buffer.from("174379pk20261016120000").toString("base64")));
  test("timestamp is Nairobi time", () => assert.equal(darajaTimestamp(new Date("2026-10-16T09:05:07Z")), "20261016120507"));
  test("config absent without credentials; sandbox by default", () => {
    assert.equal(mpesaConfigFromEnv({} as NodeJS.ProcessEnv), null);
    const c = mpesaConfigFromEnv({ MPESA_CONSUMER_KEY: "a", MPESA_CONSUMER_SECRET: "b", MPESA_SHORTCODE: "1", MPESA_PASSKEY: "p", MPESA_CALLBACK_URL: "https://x" } as unknown as NodeJS.ProcessEnv);
    assert.equal(c?.env, "sandbox");
  });
  test("stkPush sends the documented payload and returns ids", async () => {
    const calls: { url: string; body?: Record<string, unknown> }[] = [];
    const f = (async (url: string, init?: RequestInit) => {
      calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url.includes("oauth")) return new Response(JSON.stringify({ access_token: "T" }));
      return new Response(JSON.stringify({ ResponseCode: "0", MerchantRequestID: "M1", CheckoutRequestID: "C1" }));
    }) as unknown as typeof fetch;
    const r = await stkPush(cfg, { amountMinorKes: 12345, phone: "0712345678", accountReference: "ORDER-ABCDEFGHIJK", description: "Mkenya Asili order" }, f, new Date("2026-10-16T09:00:00Z"));
    assert.deepEqual(r, { merchantRequestId: "M1", checkoutRequestId: "C1" });
    const b = calls[1]!.body!;
    assert.equal(b.Amount, 124); assert.equal(b.PartyA, "254712345678"); assert.equal(b.PhoneNumber, "254712345678"); assert.equal(b.CallBackURL, cfg.callbackUrl);
    assert.equal((b.AccountReference as string).length, 12); assert.equal((b.TransactionDesc as string).length, 13);
    assert.equal(calls[1]!.url, "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest");
  });
  test("stkPush refuses a bad number before any network call", async () => {
    let called = false;
    const f = (async () => { called = true; return new Response("{}"); }) as unknown as typeof fetch;
    await assert.rejects(() => stkPush(cfg, { amountMinorKes: 100, phone: "123", accountReference: "A", description: "B" }, f));
    assert.equal(called, false);
  });
  test("stkPush surfaces a rejected request", async () => {
    const f = (async (url: string) => (url.includes("oauth") ? new Response(JSON.stringify({ access_token: "T" })) : new Response(JSON.stringify({ errorMessage: "Bad" }), { status: 400 }))) as unknown as typeof fetch;
    await assert.rejects(() => stkPush(cfg, { amountMinorKes: 100, phone: "0712345678", accountReference: "A", description: "B" }, f), /did not accept/);
  });
  test("result codes", () => { assert.equal(classifyResult(0), "succeeded"); assert.equal(classifyResult(1032), "cancelled"); assert.equal(classifyResult(1), "failed"); assert.equal(classifyResult(2001), "failed"); });
  test("stkQuery maps a daraja answer", async () => {
    const f = (async (url: string) => (url.includes("oauth") ? new Response(JSON.stringify({ access_token: "T" })) : new Response(JSON.stringify({ ResultCode: "1032", ResultDesc: "Request cancelled by user" })))) as unknown as typeof fetch;
    assert.equal((await stkQuery(cfg, "C1", f)).state, "cancelled");
    const g = (async (url: string) => (url.includes("oauth") ? new Response(JSON.stringify({ access_token: "T" })) : new Response(JSON.stringify({ errorCode: "500.001.1001" }), { status: 500 }))) as unknown as typeof fetch;
    assert.equal((await stkQuery(cfg, "C1", g)).state, "pending");
  });
  test("callback parsing: success carries receipt and amount", () => {
    const p = parseStkCallback({ Body: { stkCallback: { MerchantRequestID: "M", CheckoutRequestID: "C", ResultCode: 0, ResultDesc: "ok", CallbackMetadata: { Item: [{ Name: "Amount", Value: 124 }, { Name: "MpesaReceiptNumber", Value: "ABC123" }, { Name: "PhoneNumber", Value: 254712345678 }] } } } });
    assert.deepEqual(p, { merchantRequestId: "M", checkoutRequestId: "C", resultCode: 0, resultDesc: "ok", receipt: "ABC123", amount: 124, phone: "254712345678" });
  });
  test("callback parsing rejects junk", () => { for (const j of [null, {}, { Body: {} }, { Body: { stkCallback: { ResultCode: "0" } } }, "x"]) assert.equal(parseStkCallback(j), null); });
  test("callback secret compare", () => { assert.equal(callbackSecretOk("abc", "abc"), true); assert.equal(callbackSecretOk("abd", "abc"), false); assert.equal(callbackSecretOk("", ""), false); });
});

function memStore(p: PaymentRecord): PaymentStore & { history: string[]; rec: PaymentRecord } {
  const s = { rec: { ...p }, history: [] as string[],
    async findByProviderRef(_pr: string, ref: string) { return ref === s.rec.providerRef ? { ...s.rec } : null; },
    async applyStatus(_id: string, from: PaymentRecord["status"], to: PaymentRecord["status"]) { if (s.rec.status !== from) return false; s.rec.status = to; s.history.push(`${from}->${to}`); return true; } };
  return s;
}
const rec = (over: Partial<PaymentRecord> = {}): PaymentRecord => ({ id: "p1", provider: "mpesa", providerRef: "C1", status: "PENDING", amountMinor: 12400, currency: "KES", ...over });

describe("settlement", () => {
  test("verified success marks paid once; a replay changes nothing", async () => {
    const s = memStore(rec());
    let verifies = 0;
    const v = async () => { verifies++; return { state: "succeeded" as const, amountMinor: 12400, currency: "KES" }; };
    assert.deepEqual(await settle(s, "mpesa", "C1", v), { kind: "updated", status: "SUCCEEDED" });
    assert.deepEqual(await settle(s, "mpesa", "C1", v), { kind: "already-final", status: "SUCCEEDED" });
    assert.equal(verifies, 1); assert.deepEqual(s.history, ["PENDING->SUCCEEDED"]);
  });
  test("a redirect or callback alone cannot mark paid: verify says pending", async () => {
    const s = memStore(rec());
    assert.deepEqual(await settle(s, "mpesa", "C1", async () => ({ state: "pending" })), { kind: "still-pending" });
    assert.equal(s.rec.status, "PENDING");
  });
  test("wrong amount is not accepted", async () => {
    const s = memStore(rec());
    assert.deepEqual(await settle(s, "mpesa", "C1", async () => ({ state: "succeeded", amountMinor: 100, currency: "KES" })), { kind: "amount-mismatch" });
    assert.equal(s.rec.status, "PENDING");
  });
  test("wrong currency is not accepted", async () => {
    const s = memStore(rec());
    assert.deepEqual(await settle(s, "mpesa", "C1", async () => ({ state: "succeeded", amountMinor: 12400, currency: "USD" })), { kind: "amount-mismatch" });
  });
  test("a failed payment is final and cannot be flipped by a later 'success' message", async () => {
    const s = memStore(rec({ status: "FAILED" }));
    assert.deepEqual(await settle(s, "mpesa", "C1", async () => ({ state: "succeeded", amountMinor: 12400, currency: "KES" })), { kind: "already-final", status: "FAILED" });
  });
  test("unknown reference", async () => assert.deepEqual(await settle(memStore(rec()), "mpesa", "NOPE", async () => ({ state: "succeeded" })), { kind: "unknown-payment" }));
  test("cancelled by customer", async () => {
    const s = memStore(rec());
    assert.deepEqual(await settle(s, "mpesa", "C1", async () => ({ state: "cancelled" })), { kind: "updated", status: "CANCELLED" });
  });
});

const pcfg: PesapalConfig = { env: "sandbox", consumerKey: "k", consumerSecret: "s", ipnId: "ipn", callbackUrl: "https://x.test/return" };
describe("Pesapal (hosted card checkout)", () => {
  test("config absent without credentials", () => assert.equal(pesapalConfigFromEnv({} as NodeJS.ProcessEnv), null));
  test("submitOrder returns a hosted-page redirect and sends no card data", async () => {
    let sent = "";
    const f = (async (url: string, init?: RequestInit) => { if (url.includes("RequestToken")) return new Response(JSON.stringify({ token: "T" })); sent = String(init?.body); return new Response(JSON.stringify({ order_tracking_id: "TR1", redirect_url: "https://pay.example/hosted" })); }) as unknown as typeof fetch;
    const r = await submitOrder(pcfg, { merchantReference: "ORD1", amountMinor: 250000, currency: "KES", description: "Order", email: "a@b.co" }, f);
    assert.deepEqual(r, { orderTrackingId: "TR1", redirectUrl: "https://pay.example/hosted" });
    assert.match(sent, /"amount":2500/); assert.doesNotMatch(sent, /card|cvv|pan/i);
  });
  test("status maps provider words and converts amounts to minor units", async () => {
    const mk = (d: string) => (async (url: string) => (url.includes("RequestToken") ? new Response(JSON.stringify({ token: "T" })) : new Response(JSON.stringify({ payment_status_description: d, amount: 2500, currency: "KES" })))) as unknown as typeof fetch;
    assert.deepEqual((await getStatus(pcfg, "TR1", mk("Completed"))).state, "succeeded");
    assert.equal((await getStatus(pcfg, "TR1", mk("Completed"))).amountMinor, 250000);
    assert.equal((await getStatus(pcfg, "TR1", mk("Failed"))).state, "failed");
    assert.equal((await getStatus(pcfg, "TR1", mk("Pending"))).state, "pending");
  });
});
