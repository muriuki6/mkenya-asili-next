-- APPLIED as migration 0009 (src/db/migrations/0009_sharp_valkyrie.sql) after owner approval. Kept for reference.
--
-- Purely additive: four NEW tables. No existing table, column, constraint,
-- default or row is altered, and no data is touched. `orders` keeps its four
-- statuses unchanged; a payment's state lives in `payments`, and an order is
-- "paid" only when it has a SUCCEEDED payment for its full amount.
--
-- Rollback (if ever needed, before real data exists):
--   DROP TABLE refunds; DROP TABLE payment_events; DROP TABLE webhook_receipts; DROP TABLE payments;

CREATE TABLE payments (
  id               TEXT PRIMARY KEY,
  order_id         TEXT NOT NULL REFERENCES orders(id),
  provider         TEXT NOT NULL,              -- 'mpesa' | 'pesapal' | ...
  method           TEXT NOT NULL,              -- 'MPESA' | 'CARD' | ...
  status           TEXT NOT NULL DEFAULT 'INITIATED',
  amount_minor     INTEGER NOT NULL CHECK (amount_minor > 0),  -- integer cents, KES primary
  currency         TEXT NOT NULL,
  fx_rate_to_kes   REAL,                       -- locked at pricing time when currency <> 'KES'
  provider_ref     TEXT,                       -- CheckoutRequestID / order_tracking_id
  receipt          TEXT,                       -- M-Pesa receipt / card confirmation code
  payer_masked     TEXT,                       -- e.g. 2547••••5678 (never the full number)
  idempotency_key  TEXT NOT NULL,
  failure_reason   TEXT,
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);
CREATE UNIQUE INDEX payments_provider_ref_idx ON payments(provider, provider_ref) WHERE provider_ref IS NOT NULL;
CREATE UNIQUE INDEX payments_idempotency_idx  ON payments(idempotency_key);
CREATE INDEX payments_order_idx  ON payments(order_id);
CREATE INDEX payments_status_idx ON payments(status);

-- Append-only audit history of every status change (who/what moved it, and why).
CREATE TABLE payment_events (
  id           TEXT PRIMARY KEY,
  payment_id   TEXT NOT NULL REFERENCES payments(id),
  from_status  TEXT,
  to_status    TEXT NOT NULL,
  source       TEXT NOT NULL,                  -- 'provider-query' | 'callback' | 'expiry-job' | 'admin-retry-verify'
  detail       TEXT,                           -- redacted JSON
  created_at   INTEGER NOT NULL
);
CREATE INDEX payment_events_payment_idx ON payment_events(payment_id);

-- Replay protection: each provider notification is recorded once.
CREATE TABLE webhook_receipts (
  id            TEXT PRIMARY KEY,
  provider      TEXT NOT NULL,
  event_key     TEXT NOT NULL,                 -- provider event id or sha256 of the body
  received_at   INTEGER NOT NULL
);
CREATE UNIQUE INDEX webhook_receipts_key_idx ON webhook_receipts(provider, event_key);

CREATE TABLE refunds (
  id            TEXT PRIMARY KEY,
  payment_id    TEXT NOT NULL REFERENCES payments(id),
  amount_minor  INTEGER NOT NULL CHECK (amount_minor > 0),
  status        TEXT NOT NULL DEFAULT 'REQUESTED',   -- REQUESTED | PROCESSING | COMPLETED | FAILED
  reason        TEXT NOT NULL,
  requested_by  TEXT NOT NULL,                       -- admin user id
  provider_ref  TEXT,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);
CREATE INDEX refunds_payment_idx ON refunds(payment_id);
