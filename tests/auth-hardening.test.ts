import { describe, test, afterEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { safeNext } from "../src/lib/safe-redirect";
import { rateLimit, rateCheck, rateReset, ipFrom } from "../src/lib/rate-limit";
import { hashResetToken, newResetToken } from "../src/lib/reset-token";
import { mailConfigured, resetPasswordEmail, sendMail } from "../src/lib/mailer";
import { demoOrdersAllowed } from "../src/lib/payments/config";

describe("safeNext", () => {
  test("keeps plain local paths", () => {
    assert.equal(safeNext("/account/orders?x=1#top"), "/account/orders?x=1#top");
    assert.equal(safeNext("/shop"), "/shop");
  });
  test("refuses anything that could leave the site", () => {
    for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "javascript:alert(1)", "evil", "", "/a\nb", "/a\\b", "///x", "/\t/evil.example"]) {
      assert.equal(safeNext(bad), "/account", JSON.stringify(bad));
    }
    assert.equal(safeNext(null), "/account");
    assert.equal(safeNext(undefined, "/x"), "/x");
    assert.equal(safeNext("/" + "a".repeat(600)), "/account");
  });
});

describe("rateLimit", () => {
  test("allows up to the limit, then says how long to wait", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) assert.equal(rateLimit("k1", 3, 60_000, t + i).ok, true);
    const blocked = rateLimit("k1", 3, 60_000, t + 10);
    assert.equal(blocked.ok, false);
    if (!blocked.ok) assert.ok(blocked.retryAfterSec >= 59 && blocked.retryAfterSec <= 60);
    assert.equal(rateLimit("k1", 3, 60_000, t + 61_000).ok, true, "window slides");
  });
  test("keys are independent and can be reset", () => {
    for (let i = 0; i < 2; i++) rateLimit("a", 2, 60_000);
    assert.equal(rateLimit("a", 2, 60_000).ok, false);
    assert.equal(rateLimit("b", 2, 60_000).ok, true);
    rateReset("a");
    assert.equal(rateLimit("a", 2, 60_000).ok, true);
  });
  test("rateCheck looks without counting", () => {
    for (let i = 0; i < 5; i++) assert.equal(rateCheck("peek", 2, 60_000).ok, true);
    rateLimit("peek", 2, 60_000); rateLimit("peek", 2, 60_000);
    assert.equal(rateCheck("peek", 2, 60_000).ok, false);
  });
  test("reads the first forwarded address", () => {
    assert.equal(ipFrom((n) => (n === "x-forwarded-for" ? "1.2.3.4, 10.0.0.1" : null)), "1.2.3.4");
    assert.equal(ipFrom(() => null), "unknown");
  });
});

describe("reset token", () => {
  test("is long, unique, and only its hash is kept", () => {
    const a = newResetToken(), b = newResetToken();
    assert.notEqual(a, b);
    assert.ok(a.length >= 43 && /^[\w-]+$/.test(a));
    const h = hashResetToken(a);
    assert.equal(h, crypto.createHash("sha256").update(a).digest("hex"));
    assert.notEqual(h, a);
    assert.equal(hashResetToken(a), h);
  });
});

describe("mailer", () => {
  const env = { RESEND_API_KEY: "re_test", MAIL_FROM: "Mkenya Asili <hello@example.test>" };
  test("is configured only with both settings", () => {
    assert.equal(mailConfigured({}), false);
    assert.equal(mailConfigured({ RESEND_API_KEY: "x" }), false);
    assert.equal(mailConfigured(env), true);
  });
  test("does nothing, and says so, when not configured", async () => {
    let called = false;
    const r = await sendMail({ to: "a@b.c", subject: "s", text: "t", html: "h" }, {}, (async () => { called = true; return new Response("{}"); }) as typeof fetch);
    assert.deepEqual(r, { ok: false, reason: "not-configured" });
    assert.equal(called, false);
  });
  test("posts to Resend with the key and the message", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const r = await sendMail({ to: "a@b.c", subject: "Hi", text: "t", html: "<p>h</p>" }, env, (async (url: string, init: RequestInit) => { seen = { url, init }; return new Response("{}", { status: 200 }); }) as unknown as typeof fetch);
    assert.equal(r.ok, true);
    assert.equal(seen!.url, "https://api.resend.com/emails");
    assert.equal((seen!.init.headers as Record<string, string>).authorization, "Bearer re_test");
    const body = JSON.parse(seen!.init.body as string);
    assert.deepEqual(body.to, ["a@b.c"]);
    assert.equal(body.from, env.MAIL_FROM);
  });
  test("reports a refusal instead of pretending it was sent", async () => {
    const r = await sendMail({ to: "a@b.c", subject: "s", text: "t", html: "h" }, env, (async () => new Response('{"message":"domain not verified"}', { status: 403 })) as typeof fetch);
    assert.equal(r.ok, false);
  });
  test("the reset email carries the link and escapes the name", () => {
    const m = resetPasswordEmail({ name: "<b>Amina</b> K", url: "https://x.test/reset-password?token=abc", minutes: 30 });
    assert.ok(m.text.includes("https://x.test/reset-password?token=abc"));
    assert.ok(m.html.includes("&lt;b&gt;Amina&lt;/b&gt;"));
    assert.ok(!m.html.includes("<b>Amina"));
  });
});

describe("demo orders", () => {
  test("are on in development, and in production only when asked for", () => {
    assert.equal(demoOrdersAllowed({ NODE_ENV: "development" } as NodeJS.ProcessEnv), true);
    assert.equal(demoOrdersAllowed({ NODE_ENV: "production" } as NodeJS.ProcessEnv), false);
    assert.equal(demoOrdersAllowed({ NODE_ENV: "production", ALLOW_DEMO_ORDERS: "1" } as NodeJS.ProcessEnv), true);
    assert.equal(demoOrdersAllowed({ NODE_ENV: "production", ALLOW_DEMO_ORDERS: "true" } as NodeJS.ProcessEnv), false);
  });
});
