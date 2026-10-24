import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { computeTotals, discountAmountUSD, discountProblem, shippingFor, type DiscountRule, type ShippingRule } from "../src/lib/pricing";
import { isDesignLive } from "../src/lib/catalogue";

const d = (o: Partial<DiscountRule> = {}): DiscountRule => ({
  id: "1", code: "X", kind: "PERCENT", value: 10, minSubtotalUSD: null, maxUses: null, usedCount: 0,
  startsAt: null, endsAt: null, active: true, ...o
});
const m = (o: Partial<ShippingRule> = {}): ShippingRule => ({ id: "s1", name: "Std", priceUSD: 8, freeOverUSD: null, countries: null, active: true, ...o });

describe("discounts", () => {
  test("percent and fixed, never more than the subtotal", () => {
    assert.equal(discountAmountUSD(d({ value: 10 }), 80), 8);
    assert.equal(discountAmountUSD(d({ kind: "FIXED", value: 500 }), 80), 80);
    assert.equal(discountAmountUSD(d({ value: 250 }), 80), 80);
  });
  test("rejections", () => {
    const now = new Date("2026-06-01");
    assert.match(discountProblem(null, 50, now)!, /isn't valid/);
    assert.match(discountProblem(d({ active: false }), 50, now)!, /isn't valid/);
    assert.match(discountProblem(d({ startsAt: new Date("2026-07-01") }), 50, now)!, /isn't active yet/);
    assert.match(discountProblem(d({ endsAt: new Date("2026-05-01") }), 50, now)!, /expired/);
    assert.match(discountProblem(d({ maxUses: 3, usedCount: 3 }), 50, now)!, /fully used/);
    assert.match(discountProblem(d({ minSubtotalUSD: 100 }), 50, now)!, /at least \$100\.00/);
    assert.equal(discountProblem(d(), 50, now), null);
  });
});

describe("shipping", () => {
  test("no methods configured means no charge", () => {
    assert.deepEqual(shippingFor([], null, "Kenya", 50), { method: null, amountUSD: 0 });
    assert.deepEqual(shippingFor([m({ active: false })], null, "Kenya", 50), { method: null, amountUSD: 0 });
  });
  test("once configured a choice is required and country-limited", () => {
    assert.ok(shippingFor([m()], null, "Kenya", 50).error);
    assert.equal(shippingFor([m()], "s1", "Kenya", 50).amountUSD, 8);
    assert.ok(shippingFor([m({ countries: ["kenya"] })], "s1", "Uganda", 50).error);
    assert.equal(shippingFor([m({ countries: ["kenya"] })], "s1", " KENYA ", 50).amountUSD, 8);
    assert.ok(shippingFor([m(), m({ id: "s2" })], "nope", "Kenya", 50).error);
  });
  test("free over a threshold", () => {
    assert.equal(shippingFor([m({ freeOverUSD: 100 })], "s1", "Kenya", 100).amountUSD, 0);
    assert.equal(shippingFor([m({ freeOverUSD: 100 })], "s1", "Kenya", 99.99).amountUSD, 8);
  });
});

describe("totals", () => {
  test("plain order is unchanged", () => {
    assert.deepEqual(computeTotals({ subtotalUSD: 35, discountUSD: 0, shippingUSD: 0, tax: null }), { subtotalUSD: 35, discountUSD: 0, shippingUSD: 0, taxUSD: 0, taxIncludedUSD: 0, totalUSD: 35 });
  });
  test("discount, delivery and added tax", () => {
    const t = computeTotals({ subtotalUSD: 100, discountUSD: 10, shippingUSD: 8, tax: { ratePercent: 16, inclusive: false, label: "VAT" } });
    assert.equal(t.taxUSD, 14.4); // tax on the discounted items only
    assert.equal(t.totalUSD, 112.4);
  });
  test("inclusive tax is shown, not added", () => {
    const t = computeTotals({ subtotalUSD: 116, discountUSD: 0, shippingUSD: 0, tax: { ratePercent: 16, inclusive: true, label: "VAT" } });
    assert.equal(t.taxUSD, 0);
    assert.equal(t.taxIncludedUSD, 16);
    assert.equal(t.totalUSD, 116);
  });
  test("zero or missing rate means no tax", () => {
    assert.equal(computeTotals({ subtotalUSD: 50, discountUSD: 0, shippingUSD: 0, tax: { ratePercent: 0, inclusive: false, label: "VAT" } }).totalUSD, 50);
  });
  test("a discount can't push the total below delivery", () => {
    assert.equal(computeTotals({ subtotalUSD: 30, discountUSD: 999, shippingUSD: 5, tax: null }).totalUSD, 5);
  });
});

describe("publication", () => {
  const now = new Date("2026-06-01T12:00:00Z");
  test("only published designs, and not before their date", () => {
    assert.equal(isDesignLive({ status: "PUBLISHED", publishAt: null }, now), true);
    assert.equal(isDesignLive({ status: "DRAFT", publishAt: null }, now), false);
    assert.equal(isDesignLive({ status: "ARCHIVED", publishAt: null }, now), false);
    assert.equal(isDesignLive({ status: "PUBLISHED", publishAt: new Date("2026-06-02") }, now), false);
    assert.equal(isDesignLive({ status: "PUBLISHED", publishAt: new Date("2026-05-30") }, now), true);
  });
});
