import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { makePaymentStore } from "../src/lib/payments/store-core";
import { settle } from "../src/lib/payments/settle";

// A throwaway database in the OS temp dir. The project's real database is never opened.
const file = path.join(mkdtempSync(path.join(tmpdir(), "mk-pay-")), "t.db");
const client = createClient({ url: `file:${file}` });
const db = drizzle(client, { schema });
const store = makePaymentStore(db);

async function seed(orderId: string, payId: string, ref: string) {
  await client.execute({ sql: "INSERT INTO orders (id,user_id,status,currency,total_amount,shipping_name,shipping_line1,shipping_city,shipping_country,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)", args: [orderId, "u1", "PENDING", "KES", 1000, "A", "B", "C", "KE", Date.now(), Date.now()] });
  await client.execute({ sql: "INSERT INTO payments (id,order_id,provider,method,status,amount_minor,currency,provider_ref,idempotency_key,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)", args: [payId, orderId, "mpesa", "MPESA", "PENDING", 100000, "KES", ref, `k-${payId}`, Date.now(), Date.now()] });
}
const orderStatus = async (id: string) => (await db.select({ s: schema.orders.status }).from(schema.orders).where(eq(schema.orders.id, id)))[0]?.s;
const payStatus = async (id: string) => (await db.select({ s: schema.payments.status }).from(schema.payments).where(eq(schema.payments.id, id)))[0]?.s;
const events = async (id: string) => db.select().from(schema.paymentEvents).where(eq(schema.paymentEvents.paymentId, id));

describe("payment store on a real SQLite database", () => {
  before(async () => { await client.execute("PRAGMA foreign_keys = OFF"); await migrate(db, { migrationsFolder: path.join(__dirname, "../src/db/migrations") }); });

  test("success marks the order paid, once, and replays change nothing", async () => {
    await seed("o1", "p1", "R1");
    const ok = { state: "succeeded" as const, amountMinor: 100000, currency: "KES", detail: { source: "t", receipt: "ABC123" } };
    assert.deepEqual(await settle(store, "mpesa", "R1", async () => ok), { kind: "updated", status: "SUCCEEDED" });
    assert.equal((await orderStatus("o1")), "PAID");
    assert.equal((await events("p1")).length, 1);
    assert.deepEqual(await settle(store, "mpesa", "R1", async () => ok), { kind: "already-final", status: "SUCCEEDED" });
    assert.equal((await events("p1")).length, 1);
  });

  test("failure cancels the order; a later success cannot revive it", async () => {
    await seed("o2", "p2", "R2");
    assert.deepEqual(await settle(store, "mpesa", "R2", async () => ({ state: "failed", detail: { source: "t", reason: "cancelled by user" } })), { kind: "updated", status: "FAILED" });
    assert.equal((await orderStatus("o2")), "CANCELLED");
    const late = await settle(store, "mpesa", "R2", async () => ({ state: "succeeded", amountMinor: 100000, currency: "KES" }));
    assert.deepEqual(late, { kind: "already-final", status: "FAILED" });
    assert.equal((await payStatus("p2")), "FAILED");
    assert.equal((await orderStatus("o2")), "CANCELLED");
  });

  test("wrong amount is never accepted", async () => {
    await seed("o3", "p3", "R3");
    assert.deepEqual(await settle(store, "mpesa", "R3", async () => ({ state: "succeeded", amountMinor: 100, currency: "KES" })), { kind: "amount-mismatch" });
    assert.equal((await payStatus("p3")), "PENDING");
    assert.equal((await orderStatus("o3")), "PENDING");
  });

  test("two racing writers: exactly one wins", async () => {
    await seed("o4", "p4", "R4");
    const [a, b] = await Promise.all([store.applyStatus("p4", "PENDING", "SUCCEEDED", { source: "a" }), store.applyStatus("p4", "PENDING", "SUCCEEDED", { source: "b" })]);
    assert.equal([a, b].filter(Boolean).length, 1);
    assert.equal((await events("p4")).length, 1);
  });

  test("secrets are redacted from event detail", async () => {
    await seed("o5", "p5", "R5");
    await store.applyStatus("p5", "PENDING", "FAILED", { source: "t", token: "SECRET-VALUE", reason: "x" });
    assert.ok(!(await events("p5"))[0].detail?.includes("SECRET-VALUE"));
  });
});
