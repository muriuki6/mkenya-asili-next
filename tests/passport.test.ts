import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { CODE_PATTERN, recordStatus, LINK_LIMIT_NOTE, publicJourneyLabel } from "../src/lib/passport-status";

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

import { parseVideo, cleanStoryInput, pick, parseImageUrl, parseLines, parseColourMeanings, parseTopics, communityPhoto } from "../src/lib/story-content";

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

describe("story page text helpers", () => {
  test("photo addresses", () => {
    assert.equal(parseImageUrl("/img/story/naisula-sankei.jpg"), "/img/story/naisula-sankei.jpg");
    assert.equal(parseImageUrl("https://cdn.example.com/a/b.webp"), "https://cdn.example.com/a/b.webp");
    for (const bad of ["", "http://x.com/a.jpg", "javascript:alert(1)", "data:image/png;base64,AAAA", "/img/../secret.jpg", "/img//x.jpg", "/other/x.jpg", "/img/x.html", "https://x.com/a.svg", "ftp://x/a.jpg"]) assert.equal(parseImageUrl(bad), null, bad);
  });
  test("artisan photo goes through cleaning", () => {
    assert.equal(cleanStoryInput({ artisanPhotoUrl: "/img/story/x.jpg" }).values.artisanPhotoUrl, "/img/story/x.jpg");
    assert.ok(cleanStoryInput({ artisanPhotoUrl: "http://x.com/a.jpg" }).errors.length > 0);
  });
  test("one item per line, bullets and numbers dropped", () => {
    assert.deepEqual(parseLines("1. Seed beading\n- Pattern sequencing\n\n  \u2022 Weaving "), ["Seed beading", "Pattern sequencing", "Weaving"]);
    assert.deepEqual(parseLines(null), []);
  });
  test("colour meanings", () => {
    const r = parseColourMeanings("Red: bravery and unity\nBlue - the sky\nWhite \u2014 purity\nJust a sentence about everything.");
    assert.deepEqual(r.items.map((i) => i.name), ["Red", "Blue", "White"]);
    assert.equal(r.items[0].text, "bravery and unity");
    assert.deepEqual(r.rest, ["Just a sentence about everything."]);
  });
  test("topics", () => {
    const t = parseTopics("Beadwork in daily life\nIt is worn every day.\n\nA lone paragraph. It has no heading.");
    assert.deepEqual(t[0], { heading: "Beadwork in daily life", body: "It is worn every day." });
    assert.equal(t[1].heading, null);
  });
});

describe("community photos", () => {
  test("known communities have a bundled photo, unknown ones do not", () => {
    assert.equal(communityPhoto("kajiado"), "/img/comm-kajiado.webp");
    assert.equal(communityPhoto("west-pokot"), "/img/comm-pokot.webp");
    assert.equal(communityPhoto("nowhere"), null);
  });
});

describe("journey labels for the public", () => {
  test("a buyer's city never reaches a stranger", () => {
    assert.equal(publicJourneyLabel("Worn in Nairobi"), "Worn");
    assert.equal(publicJourneyLabel("Activated in Nairobi"), "Activated");
    assert.equal(publicJourneyLabel("Made in Kajiado"), "Made in Kajiado");
    assert.equal(publicJourneyLabel("Shipped"), "Shipped");
  });
});

import { collectionLabel, communityLabel, originLine, longDate, shortDate, mrzLines, storyRows, rewardRows } from "../src/lib/passport-doc";

describe("passport document wording", () => {
  test("collection and community labels do not double up", () => {
    assert.equal(collectionLabel("Heritage Collection"), "Heritage Collection");
    assert.equal(collectionLabel("Heritage"), "Heritage Collection");
    assert.equal(collectionLabel(""), "The Collection");
    assert.equal(communityLabel("Kajiado"), "Kajiado Community");
    assert.equal(communityLabel("Maasai Community"), "Maasai Community");
  });
  test("origin prefers the artisan's own line and always says Kenya", () => {
    assert.equal(originLine("Kajiado County, Rift Valley, Kenya", "Narok County"), "Kajiado County, Rift Valley, Kenya");
    assert.equal(originLine("Rift Valley", null), "Rift Valley, Kenya");
    assert.equal(originLine("", "Narok County"), "Narok County, Kenya");
    assert.equal(originLine(null, null), "Kenya");
  });
  test("dates are stable across time zones", () => {
    const d = new Date("2026-02-15T23:30:00Z");
    assert.equal(longDate(d), "15 February 2026");
    assert.equal(shortDate(d), "15 Feb 2026");
  });
});

describe("passport machine-readable lines", () => {
  test("built from the record, fixed width, only A-Z 0-9 and <", () => {
    const [a, b] = mrzLines("Naisula Sankei", "MB001", 1, 100);
    assert.equal(a, "MKENYAASILI<<NAISULA<<SANKEI" + "<".repeat(8));
    assert.equal(b, "MB001<<KEN<001<100" + "<".repeat(18));
    assert.equal(a.length, 36);
    assert.equal(b.length, 36);
  });
  test("accents, punctuation and long names are tamed", () => {
    const [a, b] = mrzLines("Élodie O'Brien-Wanjiku Kamau Mwangi Njeri", "ma-0042", 12, 5000);
    assert.match(a, /^[A-Z0-9<]{36}$/);
    assert.match(b, /^[A-Z0-9<]{36}$/);
    assert.ok(a.startsWith("MKENYAASILI<<ELODIE<<O<<BRIEN"));
    assert.ok(b.startsWith("MA0042<<KEN<012<5000"));
  });
});

describe("passport stories and rewards", () => {
  test("video is locked until the piece is activated and has a video", () => {
    const all = new Set(["welcome", "artisan", "culture", "impact"]);
    assert.equal(storyRows(all, true, false).at(-1)?.unlocked, false);
    assert.equal(storyRows(all, false, true).at(-1)?.unlocked, false);
    assert.equal(storyRows(all, true, true).at(-1)?.unlocked, true);
    assert.deepEqual(storyRows(new Set(), false, false).map((r) => r.unlocked), [false, false, false, false, false]);
  });
  test("strangers see the list without anyone's progress", () => {
    const rows = rewardRows(null);
    assert.ok(rows.length >= 3);
    assert.ok(rows.every((r) => r.state === null));
  });
  test("the owner sees only what was really earned", () => {
    const rows = rewardRows({ earnedLabels: new Set(["First Tap"]), points: 100 });
    const by = Object.fromEntries(rows.map((r) => [r.label, r.state]));
    assert.equal(by["First Tap"], "earned");
    assert.equal(by["Share Your Story"], "pending");
    assert.equal(by["Refer a Friend"], "pending");
    assert.equal(by["Exclusive Access"], "pending");
    const rich = rewardRows({ earnedLabels: new Set(), points: 650 });
    assert.equal(rich.find((r) => r.label === "Exclusive Access")?.state, "earned");
  });
});

import { initiativeFocus, allocationShares } from "../src/lib/impact-focus";

describe("impact initiatives", () => {
  test("focus is only ever a hint for the icon", () => {
    assert.equal(initiativeFocus("Bursary Fund — Secondary Education"), "education");
    assert.equal(initiativeFocus("Mobile Health Clinic Access"), "health");
    assert.equal(initiativeFocus("Beadwork Training — Next Generation"), "skills");
    assert.equal(initiativeFocus("Traditional Materials Sourcing"), "materials");
    assert.equal(initiativeFocus("Something else entirely"), "general");
  });
  test("shares come from the recorded amounts, never from a made-up progress figure", () => {
    assert.deepEqual(allocationShares([1200, 950, 800, 400]), [36, 28, 24, 12]);
    assert.deepEqual(allocationShares([0, 0]), [0, 0]);
    assert.deepEqual(allocationShares([]), []);
    assert.deepEqual(allocationShares([100, -5]), [100, 0]);
  });
});
