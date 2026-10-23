# Payments — status, decisions and what is needed

**State today:** M-Pesa and card payments are **wired into checkout, the customer order page and the admin area**, behind the approved, additive migration `0009_sharp_valkyrie.sql` (four new tables: `payments`, `payment_events`, `webhook_receipts`, `refunds`; no existing table touched). The code is unit-tested with mocked providers (43 tests) and integration-tested against a throwaway SQLite database (5 tests). **No real provider has been called**: there are no credentials in this environment, so nothing has been sandbox-tested against Safaricom or Pesapal.

With **no provider configured**, checkout behaves exactly as before (legacy order recorded as `PAID`, no money moved) and the checkout page says plainly that no online payment is connected. With a provider configured, orders are created `PENDING`, the piece is reserved, and the order becomes `PAID` only after the provider confirms. Nothing here simulates a payment.

**Order status and payment status are separate.** The order page and the admin order page show both. Admins cannot set an order to PAID/FULFILLED without a confirmed payment, and cannot change an order while a payment is in flight (`updateOrderStatusAction` guard). No screen or code path can turn a failed/cancelled/expired payment into a success.

## Classification of each method

| Method | Status |
|---|---|
| **M-Pesa (Daraja STK Push)** | Code written + unit-tested against mocked Daraja. **Awaiting credentials** (consumer key/secret, shortcode, passkey, public HTTPS callback URL). Not sandbox-tested against Safaricom: no credentials in this environment. |
| **Cards (Visa/Mastercard, 3-D Secure)** | Hosted-checkout adapter written for **Pesapal v3** (card data never touches this site). Unit-tested against mocked responses. **Awaiting merchant account/credentials.** Provider endpoints must be confirmed against your Pesapal account docs. |
| **Binance Pay** | **Not implemented — requires merchant approval.** Needs a verified Binance Pay merchant account and Binance's confirmation that your business and country are supported; I could not confirm either from public sources. It will not be offered or claimed until you hold verified merchant credentials. |
| **Bank transfer** | Not implemented. Needs manual reconciliation (match a transfer reference to an order) and an admin screen; feasible now that the payments tables exist. |
| **PayPal** | Not implemented. Available to Kenyan accounts mainly for paying/receiving with limits; assess after M-Pesa and cards are live. |
| **Stripe** | **Unsuitable for a Kenyan business account** per public reports (Stripe does not onboard merchants in Kenya) unless you register a company in a supported country. Not recommended. |

## Provider comparison (cards)

Confirm fees and terms with each provider; I did not verify live pricing.

- **Pesapal** — Kenyan, hosted checkout, cards + M-Pesa + Airtel in one integration, IPN + status API. *Chosen for the adapter.*
- **Flutterwave / Paystack / DPO** — also support Kenya; similar hosted-checkout model. The adapter interface (`submitOrder` / `getStatus`) is small, so swapping is cheap.
- **Direct Daraja** is used for M-Pesa because it is the primary channel and has no gateway margin.

## Security design (implemented in code, tested)

- Amounts are integer minor units; M-Pesa amounts round **up** to whole shillings; FX uses a **locked** rate stored with the order.
- Kenyan numbers normalised to `2547XXXXXXXX`; invalid numbers refused before any network call. The customer enters their PIN on their phone — this code never sees one.
- **A payment becomes paid only through `settle()`**, which asks the provider directly (STK Query / Pesapal status). A callback, IPN or browser redirect is only a prompt to check; it never marks anything paid. Amount and currency must match the stored record.
- Idempotent and replay-safe: a repeat for a settled payment changes nothing. Failed/cancelled/expired payments are final and **cannot** be flipped to success (no code path, and no admin override).
- Daraja callbacks are unsigned, so the callback URL carries a long random secret (constant-time compare) and the body is never trusted.
- Secrets live in `.env` only; sandbox is the default; production requires `MPESA_ENV=production` / `PESAPAL_ENV=production`.

## Where things are

- Customer: `/checkout` (M-Pesa phone or card), `/checkout/return` (verifies server-side, never trusts the redirect), `/account/orders/[id]` (payment panel; re-checks with the provider every few seconds while pending).
- Callbacks: `/api/payments/mpesa/callback/[secret]`, `/api/payments/pesapal/ipn`.
- Admin: `/admin/payments` (search by order/receipt/reference, filter by status/method) and `/admin/payments/[id]` (full event history, "Re-check with provider", refund records). Permissions `payments.view`, `payments.verify` (shop and super admin), `payments.refund` (super admin only; support admin is view-only). Late successes on an already-failed payment are flagged for manual reconciliation.
- Refunds: the screen **records a refund you have already paid out**; it does not move money. Automated provider refunds are not connected.
- Stuck `PENDING` payments are expired (after re-asking the provider) whenever staff open the Payments list; there is no background job, so for unattended expiry add a scheduled call.

## What I need from you (to finish)

1. **Run the migration on your own database** after a backup (Admin → Database Management → Backups): `npm run db:migrate`. It only creates tables and indexes.
2. Safaricom Daraja credentials (sandbox first), then Safaricom go-live for production; a public HTTPS callback URL containing `MPESA_CALLBACK_SECRET`.
3. A Pesapal (or chosen gateway) merchant account and sandbox keys; confirm the endpoints in `pesapal.ts` against your account docs.
4. Your refund, delivery and returns policies (I have not invented any).
5. Sandbox end-to-end test with real credentials before switching to production. Production is never selected automatically.
