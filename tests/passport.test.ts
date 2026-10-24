import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { CODE_PATTERN, recordStatus, LINK_LIMIT_NOTE } from "../src/lib/passport-status";

describe("passport codes", () => {
  test("accepts normal codes", () => {
    for (const c of ["MB001", "mb001", "MA-0042"]) assert.ok(CODE_PATTERN.test(c), c);
  });
  test("rejects anything that is not a plain code", () => {
    for (const c of ["", "a", "../etc", "MB001/../x", "MB 001", "x'; drop", "A".repeat(41)]) assert.ok(!CODE_PATTERN.test(c), c);
  });
});

describe("record status wording", () => {
  test("never claims authenticity from a link alone", () => {
    for (const s of ["IN_STOCK", "SOLD", "ACTIVATED"] as const) {
      const r = recordStatus(s);
      assert.doesNotMatch(`${r.label} ${r.detail}`.toLowerCase(), /authentic|verified|genuine/);
    }
    assert.match(LINK_LIMIT_NOTE, /copied/);
  });
});

import { parseVideo, cleanStoryInput, pick } from "../src/lib/story-content";

describe("story content helpers", () => {
  test("video links", () => {
    assert.deepEqual(parseVideo("https://youtu.be/dQw4w9WgXcQ"), { kind: "iframe", src: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ" });
    assert.equal(parseVideo("https://www.youtube.com/watch?v=dQw4w9WgXcQ")?.kind, "iframe");
    assert.equal(parseVideo("https://vimeo.com/123456789")?.kind, "iframe");
    assert.equal(parseVideo("https://cdn.example.com/a.mp4")?.kind, "file");
    for (const bad of ["http://youtu.be/dQw4w9WgXcQ", "javascript:alert(1)", "https://evil.example/x.html", "https://youtube.com.evil.io/watch?v=dQw4w9WgXcQ", "", "nonsense"]) assert.equal(parseVideo(bad), null, bad);
  });
  test("cleaning", () => {
    const ok = cleanStoryInput({ itemName: "  Warrior  ", artisanYears: "12", artisanVideoUrl: "" });
    assert.equal(ok.values.itemName, "Warrior");
    assert.equal(ok.values.artisanYears, 12);
    assert.equal(ok.values.artisanVideoUrl, null);
    assert.equal(ok.errors.length, 0);
    assert.ok(cleanStoryInput({ artisanYears: "-3" }).errors.length > 0);
    assert.ok(cleanStoryInput({ artisanVideoUrl: "https://evil.example/x" }).errors.length > 0);
    assert.ok(cleanStoryInput({ itemName: "x".repeat(500) }).errors.length > 0);
  });
  test("pick falls back on blanks", () => {
    assert.equal(pick("", "design"), "design");
    assert.equal(pick(null, "design"), "design");
    assert.equal(pick("custom", "design"), "custom");
  });
});
