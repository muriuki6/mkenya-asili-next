# Admin audit (Oct 2026)

## Already present (inspected, working)
Designs/pieces/collections/categories CRUD with permission checks; multi-photo upload per design (alt text, reorder, primary, remove);
stock by unsold pieces with auditable adjustments + movement history; orders with status transitions; payments (M-Pesa, Pesapal) with
signed/verified callbacks, idempotency, reconciliation, refunds (super admin); users lifecycle; staff roles (7) enforced server-side;
audit log; read-only database console and backups; red admin shell.

## Added in this change
- `/admin/reports` + `/admin/reports/export?type=` — CSV for products/stock, stock movements, orders, sales summary, payments, refunds,
  customers, artisans, collections. Per-report permission, date range, formula-safe CSV, every export audited.
- `/admin/orders/[id]/document?type=invoice|packing` — printable invoice and packing slip (browser Print / Save as PDF), audited.
- Social sign-in (Google/Apple/Facebook), env-gated.

## Added in the second pass (migration 0010, additive)
- **Settings** (`/admin/settings`): business name/contact (used on invoices), tax (rate, name, inclusive or added), minimum order,
  promotion bar, default SEO title/description. Empty = not configured; no invented defaults. Super admin only.
- **Delivery methods**: USD price, optional free-over threshold, optional country list. None active = no delivery charge (old behaviour).
- **Discount codes**: percent or fixed, minimum subtotal, max uses (race-safe), start/end dates; use is given back if an unpaid order fails or an order is cancelled.
- **Checkout** prices everything on the server (`src/lib/pricing.ts`): subtotal, discount, delivery, tax, minimum order. The
  order stores the breakdown; invoices, admin and customer order pages show it. Live preview via `/api/checkout/quote` (choices only, never amounts).
  The impact ledger follows money actually paid (scaled by any discount); delivery and tax are not part of it.
- **Order cancellation by an admin** now returns pieces to the shop (with a stock movement) and refunds the discount use; cancelled orders can't be reopened.
- **Returns and exchanges** (`/admin/returns`, record from the order page): requested, approved, received, refunded, rejected, closed; a received piece can go back on sale (logged).
  Marking "refunded" records the decision only; money is refunded from the payment.
- **Notification wording** (two order notifications) editable; email isn't connected so they appear in-site only.
- **Publication**: designs are DRAFT / PUBLISHED / ARCHIVED with optional "publish on" date; hidden from shop, search, collections, community pages, cart and sitemap. Needs `products.publish`.
  Existing designs stay PUBLISHED. SEO title, meta description, tags, display order, related designs ("You may also like").
- **Piece attributes**: previous price (struck through), size, material, dimensions, weight; **cost price and margin** visible only with `finance.view` (super admin).
- **Dashboard** orders/revenue period filter (all, 7, 30, 90 days).
- New permissions: `returns.view/manage`, `discounts.manage`, `finance.view`.

## Variants
Every bracelet is already a separate coded piece with its own price, status and now size/material/dimensions/weight, so it behaves as its own variant
with its own SKU (the code). A separate "variant" table was deliberately not added.

## Still not built
Binance Pay and card processing beyond the existing Pesapal/M-Pesa (need provider choice and credentials); email delivery of notifications;
refunds were not exercised against a real provider; customer-initiated returns (admin records them); previous-price strike-through on shop cards (detail page only).
