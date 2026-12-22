import { describe, test, afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { authorizeUrl, explain, fetchProfile, isConfigured, redirectUri, SocialSignInError } from "../src/lib/oauth";

const realFetch = globalThis.fetch;
const saved = { ...process.env };
afterEach(() => { globalThis.fetch = realFetch; process.env = { ...saved }; });
beforeEach(() => {
  process.env.GOOGLE_CLIENT_ID = "gid"; process.env.GOOGLE_CLIENT_SECRET = "gsecret";
  process.env.FACEBOOK_APP_ID = "fid"; process.env.FACEBOOK_APP_SECRET = "fsecret";
  delete process.env.FACEBOOK_GRAPH_VERSION;
});

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });

describe("social sign-in", () => {
  test("a provider counts as configured only with all its keys", () => {
    assert.equal(isConfigured("google"), true);
    delete process.env.GOOGLE_CLIENT_SECRET;
    assert.equal(isConfigured("google"), false);
    assert.equal(isConfigured("apple"), false);
  });

  test("the return address is built from the site address and is the same at both steps", () => {
    const origin = "https://shop.example.test/";
    assert.equal(redirectUri("google", origin), "https://shop.example.test/api/auth/google/callback");
    const u = new URL(authorizeUrl("google", "st", origin));
    assert.equal(u.searchParams.get("redirect_uri"), redirectUri("google", origin));
    assert.equal(u.searchParams.get("state"), "st");
    assert.equal(u.searchParams.get("client_id"), "gid");
  });

  test("Facebook calls are unversioned unless a version is set", () => {
    assert.ok(authorizeUrl("facebook", "s", "https://x.test").startsWith("https://www.facebook.com/dialog/oauth?"));
    process.env.FACEBOOK_GRAPH_VERSION = "v22.0";
    assert.ok(authorizeUrl("facebook", "s", "https://x.test").startsWith("https://www.facebook.com/v22.0/dialog/oauth?"));
  });

  test("Google: exchanges the code and reads a verified profile", async () => {
    const calls: string[] = [];
    globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
      const u = String(url); calls.push(u);
      if (u.startsWith("https://oauth2.googleapis.com/token")) {
        const body = new URLSearchParams(String(init?.body));
        assert.equal(body.get("redirect_uri"), "https://x.test/api/auth/google/callback");
        assert.equal(body.get("code"), "the-code");
        return json({ access_token: "at" });
      }
      return json({ email: "Amina@Example.com", email_verified: true, name: "Amina K" });
    }) as typeof fetch;
    const p = await fetchProfile("google", "the-code", "https://x.test");
    assert.equal(p.email.toLowerCase(), "amina@example.com");
    assert.equal(p.name, "Amina K");
    assert.equal(calls.length, 2);
  });

  test("Google: an unverified email is refused", async () => {
    globalThis.fetch = (async (url: string | URL) => String(url).includes("token") ? json({ access_token: "at" }) : json({ email: "a@b.c", email_verified: false, name: "A" })) as typeof fetch;
    await assert.rejects(() => fetchProfile("google", "c", "https://x.test"), SocialSignInError);
  });

  test("a rejected code says what to check, with the provider's own error code", async () => {
    globalThis.fetch = (async () => json({ error: "redirect_uri_mismatch" }, 400)) as typeof fetch;
    await assert.rejects(
      () => fetchProfile("google", "c", "https://x.test"),
      (e: Error) => e instanceof SocialSignInError && /redirect_uri_mismatch/.test(e.message) && /Google/.test(e.message)
    );
  });

  test("Facebook: reads name and email, and refuses when no email is shared", async () => {
    globalThis.fetch = (async (url: string | URL) => String(url).includes("/oauth/access_token") ? json({ access_token: "at" }) : json({ id: "1", name: "Wanjiru", email: "w@example.com" })) as typeof fetch;
    const p = await fetchProfile("facebook", "c", "https://x.test");
    assert.deepEqual(p, { email: "w@example.com", name: "Wanjiru" });
    globalThis.fetch = (async (url: string | URL) => String(url).includes("/oauth/access_token") ? json({ access_token: "at" }) : json({ id: "1", name: "Phone Only" })) as typeof fetch;
    await assert.rejects(() => fetchProfile("facebook", "c", "https://x.test"), SocialSignInError);
  });

  test("explain: setup problems point at the setup, other failures stay generic", () => {
    assert.match(explain("apple", "invalid_client"), /rejected the site's keys/);
    assert.match(explain("google", "invalid_grant"), /already been used|expired/);
    assert.match(explain("facebook", "weird"), /Facebook sign-in failed \(weird\)/);
  });
});
