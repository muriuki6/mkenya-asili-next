import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { normalizePhone, profileCompleteness, tierProgress, mrzLines, HANDLE_PATTERN, RESERVED_HANDLES } from "../src/lib/profile-meta";
import { ringBeads, RING_SLOTS } from "../src/lib/bead-ring";
import { readAvatarDataUrl, sniffImageType } from "../src/lib/avatar";
import { profileUpdateSchema } from "../src/lib/validation";

const base = {
  name: "Nimson Muriuki", displayName: "", handle: "", bio: "", location: "", county: "", phone: "",
  socialInstagram: "", socialX: "", socialTikTok: "", socialWebsite: "",
  preferredLanguage: "en", preferredCurrency: "KES",
  notifyEmail: true, notifySms: false, notifyOrderUpdates: true, notifyStories: true, notifyCircle: true,
  showPublicPassport: false, showBracelets: true, showLocation: true
};

describe("phone numbers", () => {
  test("Kenyan formats normalise to +254", () => {
    assert.equal(normalizePhone("0712 345 678"), "+254712345678");
    assert.equal(normalizePhone("0112345678"), "+254112345678");
    assert.equal(normalizePhone("254712345678"), "+254712345678");
    assert.equal(normalizePhone("+254 712-345-678"), "+254712345678");
  });
  test("junk is rejected", () => {
    assert.equal(normalizePhone("abc"), null);
    assert.equal(normalizePhone("12345"), null);
  });
});

describe("handles", () => {
  test("pattern", () => {
    assert.ok(HANDLE_PATTERN.test("nimson-m"));
    assert.ok(!HANDLE_PATTERN.test("ab"));
    assert.ok(!HANDLE_PATTERN.test("-bad-"));
    assert.ok(!HANDLE_PATTERN.test("Has Caps"));
    assert.ok(RESERVED_HANDLES.has("admin"));
  });
});

describe("tier progress and completeness", () => {
  test("progress runs from the tier floor to the next tier", () => {
    assert.deepEqual(tierProgress(100, 500), { fraction: 0.2, remaining: 400 });
    assert.deepEqual(tierProgress(750, 1000), { fraction: 0.5, remaining: 250 });
    assert.deepEqual(tierProgress(5000, null), { fraction: 1, remaining: 0 });
  });
  test("each of five steps is worth a fifth", () => {
    assert.equal(profileCompleteness({}).percent, 0);
    assert.equal(profileCompleteness({ bio: "hi", phone: "+254712345678", avatarUrl: "x" }).percent, 60);
    assert.equal(profileCompleteness({ bio: "  " }).percent, 0);
  });
});

describe("bead ring", () => {
  test("empty collection leaves every slot hollow", () => {
    assert.deepEqual(ringBeads([]), []);
  });
  test("one bracelet fills a quarter, four close the ring, many never overflow", () => {
    assert.equal(ringBeads(["red, white"]).length, RING_SLOTS / 4);
    assert.equal(ringBeads(Array(4).fill("red, green")).length, RING_SLOTS);
    assert.ok(ringBeads(Array(40).fill("red")).length <= RING_SLOTS);
  });
  test("an arc uses its own colourway in order", () => {
    const [a, b] = ringBeads(["red, white"]);
    assert.notEqual(a, b);
  });
});

describe("avatars", () => {
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]);
  test("a real image passes and is typed from its bytes", () => {
    const r = readAvatarDataUrl(`data:image/jpeg;base64,${jpeg.toString("base64")}`);
    assert.ok(r.ok && r.mime === "image/jpeg");
  });
  test("html or svg dressed as an image is refused", () => {
    const html = Buffer.from("<script>alert(1)</script>").toString("base64");
    assert.equal(readAvatarDataUrl(`data:image/jpeg;base64,${html}`).ok, false);
    assert.equal(readAvatarDataUrl(`data:image/svg+xml;base64,${html}`).ok, false);
  });
  test("oversized photos are refused", () => {
    const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(210_000)]);
    assert.equal(readAvatarDataUrl(`data:image/jpeg;base64,${big.toString("base64")}`).ok, false);
  });
  test("sniffing", () => {
    assert.equal(sniffImageType(Buffer.from("nope")), null);
  });
});

describe("mrz", () => {
  test("is fixed width and uppercase", () => {
    const [l1, l2] = mrzLines("Nimson Muriuki", "KE-ASILI-0A1B2C");
    assert.equal(l1.length, 44);
    assert.equal(l2.length, 44);
    assert.ok(l1.startsWith("P<KENMURIUKI<<NIMSON"));
  });
});

describe("profile update schema", () => {
  test("accepts a minimal valid form and nulls the empties", () => {
    const r = profileUpdateSchema.parse(base);
    assert.equal(r.bio, null);
    assert.equal(r.handle, null);
    assert.equal(r.phone, null);
  });
  test("normalises phone, handle, socials and website", () => {
    const r = profileUpdateSchema.parse({
      ...base, handle: "  Nimson-M ", phone: "0712 345 678",
      socialInstagram: "@nimson", socialWebsite: "example.com/me"
    });
    assert.equal(r.handle, "nimson-m");
    assert.equal(r.phone, "+254712345678");
    assert.equal(r.socialInstagram, "nimson");
    assert.equal(r.socialWebsite, "https://example.com/me");
  });
  test("rejects bad input with a readable message", () => {
    assert.equal(profileUpdateSchema.safeParse({ ...base, bio: "x".repeat(281) }).success, false);
    assert.equal(profileUpdateSchema.safeParse({ ...base, handle: "admin" }).success, false);
    assert.equal(profileUpdateSchema.safeParse({ ...base, phone: "nope" }).success, false);
    assert.equal(profileUpdateSchema.safeParse({ ...base, socialWebsite: "javascript:alert(1)" }).success, false);
    assert.equal(profileUpdateSchema.safeParse({ ...base, preferredCurrency: "EUR" }).success, false);
    assert.equal(profileUpdateSchema.safeParse({ ...base, name: "A" }).success, false);
  });
});

import { receiptAmount, receiptToUsd, usdToKes } from "../src/lib/money";

describe("order receipts", () => {
  test("a KES receipt is stored in shillings, a USD receipt is untouched", () => {
    assert.equal(receiptAmount(30, "USD"), 30);
    assert.equal(receiptAmount(30, "KES"), usdToKes(30));
    assert.ok(receiptAmount(30, "KES") > 3000);
  });
  test("revenue converts KES orders back to dollars", () => {
    assert.equal(receiptToUsd(42, "USD"), 42);
    assert.ok(Math.abs(receiptToUsd(usdToKes(42), "KES") - 42) < 0.5);
  });
});

import { moveItem, readImageDataUrl, defaultAlt, MAX_FULL_BYTES } from "../src/lib/product-images";

describe("product image rules", () => {
  test("make primary moves to the front, others shift", () => {
    assert.deepEqual(moveItem(["a", "b", "c"], "c", "first"), ["c", "a", "b"]);
  });
  test("up and down stop at the ends", () => {
    assert.deepEqual(moveItem(["a", "b", "c"], "a", "up"), ["a", "b", "c"]);
    assert.deepEqual(moveItem(["a", "b", "c"], "c", "down"), ["a", "b", "c"]);
    assert.deepEqual(moveItem(["a", "b", "c"], "b", "down"), ["a", "c", "b"]);
  });
  test("an unknown id changes nothing", () => {
    assert.deepEqual(moveItem(["a", "b"], "z", "first"), ["a", "b"]);
  });
  test("only real, small images are accepted", () => {
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64)]).toString("base64");
    assert.ok(readImageDataUrl(`data:image/jpeg;base64,${jpeg}`, MAX_FULL_BYTES).ok);
    const html = Buffer.from("<svg onload=alert(1)>").toString("base64");
    assert.equal(readImageDataUrl(`data:image/jpeg;base64,${html}`, MAX_FULL_BYTES).ok, false);
    assert.equal(readImageDataUrl(`data:image/svg+xml;base64,${html}`, MAX_FULL_BYTES).ok, false);
    const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(500_000)]).toString("base64");
    assert.equal(readImageDataUrl(`data:image/jpeg;base64,${big}`, MAX_FULL_BYTES).ok, false);
  });
  test("default alt text names the design", () => {
    assert.ok(defaultAlt("Moran's Return", 0).includes("Moran's Return"));
    assert.notEqual(defaultAlt("X", 0), defaultAlt("X", 1));
  });
});

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

describe("database transactions", () => {
  // The libSQL driver is async: a synchronous transaction callback would issue
  // un-awaited queries that run outside the transaction. Every callback must be async.
  test("every transaction callback is async", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.tsx?$/.test(name) && /\.transaction\(\s*\(/.test(readFileSync(full, "utf8"))) offenders.push(full);
      }
    };
    walk(join(__dirname, "..", "src"));
    assert.deepEqual(offenders, []);
  });
});

import { slugify } from "../src/lib/slug";

describe("collections and categories", () => {
  // The 0008 migration backfills slugs in SQL (lower, spaces to hyphens, apostrophes dropped).
  // New rows get slugify(). They must agree, or old and new addresses would follow different rules.
  test("the migration's slug rule matches slugify for the existing names", () => {
    const sql = (s: string) => s.toLowerCase().replace(/ /g, "-").replace(/'/g, "");
    for (const name of ["Heritage Collection", "Bracelets", "Warrior's Pride", "Maasai Mara"]) {
      assert.equal(slugify(name), sql(name));
    }
  });
});
