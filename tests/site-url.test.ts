import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { isLocalHost, normalizeSiteUrl, resolveSiteUrl, siteUrlFromHeaders } from "../src/lib/site";
import { GET as nfcRedirect } from "../src/app/nfc/[code]/redirect/route";

const hdr = (values: Record<string, string>) => (name: string) => values[name.toLowerCase()] ?? null;

describe("normalizeSiteUrl", () => {
  test("accepts a bare domain and adds https", () => {
    assert.equal(normalizeSiteUrl("mkenyaasili.com"), "https://mkenyaasili.com");
  });
  test("keeps only the origin", () => {
    assert.equal(normalizeSiteUrl("https://mkenyaasili.com/"), "https://mkenyaasili.com");
    assert.equal(normalizeSiteUrl("https://mkenyaasili.com/shop?x=1#y"), "https://mkenyaasili.com");
    assert.equal(normalizeSiteUrl("  https://www.mkenyaasili.com  "), "https://www.mkenyaasili.com");
  });
  test("uses http for localhost and private addresses", () => {
    assert.equal(normalizeSiteUrl("localhost:3000"), "http://localhost:3000");
    assert.equal(normalizeSiteUrl("192.168.1.20:3000"), "http://192.168.1.20:3000");
  });
  test("accepts Vercel's variable form without a scheme", () => {
    assert.equal(normalizeSiteUrl("mkenya-asili.vercel.app"), "https://mkenya-asili.vercel.app");
  });
  test("rejects invalid and unsafe values", () => {
    for (const value of ["", "   ", undefined, "javascript:alert(1)", "ftp://example.com", "https://user:pw@example.com", "not a domain"]) {
      assert.equal(normalizeSiteUrl(value), null, String(value));
    }
  });
});

describe("siteUrlFromHeaders", () => {
  test("prefers forwarded host and protocol", () => {
    assert.equal(
      siteUrlFromHeaders(hdr({ "x-forwarded-host": "mkenyaasili.com", "x-forwarded-proto": "https", host: "internal:3000" })),
      "https://mkenyaasili.com"
    );
  });
  test("uses the first value of comma-separated headers", () => {
    assert.equal(
      siteUrlFromHeaders(hdr({ "x-forwarded-host": "a.example.com, b.example.com", "x-forwarded-proto": "https, http" })),
      "https://a.example.com"
    );
  });
  test("falls back to Host and infers the scheme", () => {
    assert.equal(siteUrlFromHeaders(hdr({ host: "mkenyaasili.com" })), "https://mkenyaasili.com");
    assert.equal(siteUrlFromHeaders(hdr({ host: "localhost:3055" })), "http://localhost:3055");
  });
  test("rejects malformed or hostile hosts and unknown protocols", () => {
    for (const host of ["evil.com/path", "a b", "x.com@evil.com"]) {
      assert.equal(siteUrlFromHeaders(hdr({ host })), null, host);
    }
    assert.equal(siteUrlFromHeaders(hdr({})), null);
    assert.equal(siteUrlFromHeaders(hdr({ host: "mkenyaasili.com", "x-forwarded-proto": "javascript" })), "https://mkenyaasili.com");
  });
});

describe("resolveSiteUrl", () => {
  const live = hdr({ host: "mkenya-asili.vercel.app" });

  test("uses localhost fallback when nothing is configured and no request exists", () => {
    assert.deepEqual(resolveSiteUrl({}), { url: "http://localhost:3000", source: "fallback" });
  });
  test("uses the request origin when no higher-priority source exists", () => {
    assert.deepEqual(resolveSiteUrl({ env: {}, headers: live }), { url: "https://mkenya-asili.vercel.app", source: "request" });
  });
  test("uses the actual local request host and port", () => {
    assert.deepEqual(resolveSiteUrl({ env: {}, headers: hdr({ host: "localhost:3056" }) }), {
      url: "http://localhost:3056", source: "request"
    });
    assert.deepEqual(resolveSiteUrl({ env: {}, headers: hdr({ host: "127.0.0.1:3056" }) }), {
      url: "http://127.0.0.1:3056", source: "request"
    });
  });
  test("prefers SITE_URL over NEXT_PUBLIC_SITE_URL", () => {
    assert.equal(resolveSiteUrl({ env: { SITE_URL: "a.example", NEXT_PUBLIC_SITE_URL: "b.example" } }).url, "https://a.example");
    assert.equal(resolveSiteUrl({ env: { NEXT_PUBLIC_SITE_URL: "b.example" } }).url, "https://b.example");
  });
  test("prefers the Vercel production domain over the request", () => {
    assert.deepEqual(
      resolveSiteUrl({ env: { VERCEL_PROJECT_PRODUCTION_URL: "c.example" }, headers: live }),
      { url: "https://c.example", source: "vercel-production" }
    );
  });
  test("uses deployment URL only when no request is available", () => {
    assert.deepEqual(resolveSiteUrl({ env: { VERCEL_URL: "d-123.vercel.app" } }), {
      url: "https://d-123.vercel.app", source: "vercel-deployment"
    });
    assert.equal(resolveSiteUrl({ env: { VERCEL_URL: "d-123.vercel.app" }, headers: live }).source, "request");
  });
  test("picks up a changed production domain from the runtime environment", () => {
    assert.equal(resolveSiteUrl({ env: { VERCEL_PROJECT_PRODUCTION_URL: "mkenya-asili.vercel.app" } }).url, "https://mkenya-asili.vercel.app");
    assert.equal(resolveSiteUrl({ env: { VERCEL_PROJECT_PRODUCTION_URL: "mkenyaasili.com" } }).url, "https://mkenyaasili.com");
  });
  test("ignores stale localhost env values for a live request", () => {
    assert.deepEqual(
      resolveSiteUrl({
        env: { NEXT_PUBLIC_SITE_URL: "http://localhost:3000" },
        headers: hdr({ "x-forwarded-host": "mkenya-test.vercel.app", "x-forwarded-proto": "https" })
      }),
      { url: "https://mkenya-test.vercel.app", source: "request" }
    );
  });
  test("keeps a localhost environment URL for local development", () => {
    assert.deepEqual(
      resolveSiteUrl({ env: { NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }, headers: hdr({ host: "localhost:3000" }) }),
      { url: "http://localhost:3000", source: "environment" }
    );
  });
});

describe("isLocalHost", () => {
  test("recognizes local/private hosts and leaves public domains alone", () => {
    for (const host of ["localhost", "localhost:3000", "127.0.0.1:3000", "192.168.0.4", "mac.local", "[::1]:3000"]) {
      assert.equal(isLocalHost(host), true, host);
    }
    for (const host of ["mkenyaasili.com", "mkenya.vercel.app", "www.example.co.ke"]) {
      assert.equal(isLocalHost(host), false, host);
    }
  });
});

describe("NFC redirect", () => {
  test("redirects each valid bracelet code with a relative location", () => {
    const response = nfcRedirect(new Request("https://current.example/nfc/MB012/redirect"), { params: { code: "MB012" } });
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), "/bracelet/MB012");
  });
  test("rejects malformed bracelet codes", () => {
    const response = nfcRedirect(new Request("https://current.example/nfc/x/redirect"), { params: { code: "evil/path" } });
    assert.equal(response.status, 404);
  });
});
