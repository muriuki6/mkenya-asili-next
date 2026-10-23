import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const siteDir = path.join(root, "src/app/(site)");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((e) => {
    const f = path.join(dir, e);
    if (statSync(f).isDirectory()) return pages(f);
    return e === "page.tsx" ? [f] : [];
  });
}

describe("public pages carry their own metadata", () => {
  const files = pages(siteDir);
  const titles = new Map<string, string>();
  for (const f of files) {
    const rel = path.relative(root, f);
    const src = readFileSync(f, "utf8");
    const isHome = rel === "src/app/(site)/page.tsx";
    // Private areas are noindex via robots.ts; they still need a title for the tab and history.
    test(`${rel} sets a title`, () => {
      assert.ok(isHome || /export const metadata|export async function generateMetadata|export function generateMetadata/.test(src), `${rel} has no metadata export (it would inherit the home title)`);
    });
    const m = /export const metadata[^=]*=\s*\{[^}]*?title:\s*"([^"]+)"/s.exec(src);
    if (m) {
      test(`${rel} title "${m[1]}" is unique`, () => {
        const prior = titles.get(m[1]!);
        assert.equal(prior, undefined, `"${m[1]}" is also used by ${prior}`);
        titles.set(m[1]!, rel);
      });
    }
  }
});

describe("production essentials exist", () => {
  for (const f of ["src/app/not-found.tsx", "src/app/robots.ts", "src/app/sitemap.ts", "src/app/icon.svg", "src/app/apple-icon.png", "src/app/opengraph-image.jpg", "src/app/manifest.ts", "src/app/global-error.tsx", "src/app/(site)/error.tsx", "src/app/(site)/privacy/page.tsx", "src/app/(site)/terms/page.tsx", "src/app/(site)/cookies/page.tsx"]) {
    test(f, () => assert.ok(existsSync(path.join(root, f))));
  }
  test("no loading.tsx over public routes (it would turn real 404s into HTTP 200)", () => {
    assert.equal(existsSync(path.join(root, "src/app/(site)/loading.tsx")), false);
  });
  test("robots keeps private areas out of the index", () => {
    const src = readFileSync(path.join(root, "src/app/robots.ts"), "utf8");
    for (const p of ["/admin", "/account", "/checkout", "/api/"]) assert.ok(src.includes(`"${p}"`), p);
  });
  test("analytics only loads behind consent", () => {
    const src = readFileSync(path.join(root, "src/components/consent/Analytics.tsx"), "utf8");
    assert.match(src, /if \(!allowed\) return null/);
    assert.match(src, /readConsent\(\)\?\.analytics/);
  });
  test("legal pages do not invent contact details", () => {
    for (const f of ["privacy", "terms", "cookies", "contact"]) {
      const src = readFileSync(path.join(siteDir, f, "page.tsx"), "utf8");
      assert.doesNotMatch(src, /@(?!media)[a-z0-9-]+\.(com|co\.ke|ke|org)\b/i, `${f} contains an email-like literal`);
      assert.doesNotMatch(src, /\+254\s?\d/, `${f} contains a phone literal`);
    }
  });
});
