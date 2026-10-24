import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import path from "node:path";

import { ADMIN_NAV, isGroup, isLink, liveAdminHrefs } from "../src/lib/admin/nav";

/**
 * Navigation integrity.
 *
 * `nav.ts` makes a promise in its own docstring: "Nothing here is inferred at
 * runtime. A link either goes somewhere that exists or is not a link." That is a
 * claim about the filesystem, and a claim about the filesystem is testable — so
 * it is tested here, because the two ways it can rot are both silent.
 *
 * A nav entry marked `live` whose page does not exist renders a link that 404s.
 * A page that exists but whose nav entry still says `coming` renders as inert
 * grey text: a finished editorial console, or a 228-line stock screen, sitting
 * behind a "not yet available" label, reachable only by typing the URL. Neither
 * produces a build error, a type error, or a failing action test. Both are found
 * only by asking whether the address and the directory still agree.
 */

const root = process.cwd();
const adminDir = path.join(root, "src/app/admin");

/** The page file a live `/admin/...` address resolves to. */
function pageFor(href: string): string {
  // Drop the leading `admin`: the address is `/admin/designs`, the file is
  // `src/app/admin/designs/page.tsx`, and the router root is already `adminDir`.
  const segments = href.split("/").filter(Boolean).slice(1);
  return path.join(adminDir, ...segments, "page.tsx");
}

function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) return pageFiles(full);
    return entry === "page.tsx" ? [full] : [];
  });
}

/** Every (label, entry) in the tree, groups flattened to their children. */
function flattened() {
  const out: { label: string; status: string; href?: string; blurb?: string }[] = [];
  for (const entry of ADMIN_NAV) {
    if (isGroup(entry)) {
      for (const item of entry.items) out.push(item);
    } else {
      out.push(entry);
    }
  }
  return out;
}

describe("admin navigation only links where a page exists", () => {
  const live = liveAdminHrefs(ADMIN_NAV);

  test("some live links were found", () => {
    // Guards the tests below from passing because the tree stopped being read.
    assert.ok(live.length > 5, `only found ${live.length} live hrefs`);
  });

  for (const href of live) {
    test(`${href} resolves to a page`, () => {
      assert.ok(
        existsSync(pageFor(href)),
        `${href} is marked live but ${path.relative(root, pageFor(href))} does not exist`
      );
    });
  }

  test("a promised area has no address until it is built", () => {
    // The reason AdminNavTeaser exists as its own shape. A `coming` item with an
    // href is an invented URL, and an invented URL is how a navigation ends up
    // pointing at a route somebody later builds for something else entirely.
    for (const item of flattened()) {
      if (item.status !== "coming") continue;
      assert.equal(
        item.href,
        undefined,
        `${item.label} is "coming" but carries the href ${item.href}`
      );
    }
  });

  test("no two entries point at the same address", () => {
    // A duplicate would mean one of the two is unreachable, since the rail marks
    // the active item by address.
    const seen = new Map<string, string>();
    for (const item of flattened()) {
      if (!item.href) continue;
      const clash = seen.get(item.href);
      assert.equal(clash, undefined, `${item.href} is used by both ${clash} and ${item.label}`);
      seen.set(item.href, item.label);
    }
  });

  test("every live link states why it exists", () => {
    // The blurb is the tooltip and the screen-reader explanation. An entry with
    // nothing to say is usually an entry nobody thought about.
    for (const entry of ADMIN_NAV) {
      if (isGroup(entry)) continue;
      if (!isLink(entry) || entry.status !== "live") continue;
      if (entry.href === "/admin") continue; // the dashboard speaks for itself
      assert.ok(entry.blurb, `${entry.label} is live with no blurb`);
    }
  });
});

describe("admin navigation describes the console that exists", () => {
  const pages = pageFiles(adminDir).map((file) => {
    const rel = path
      .relative(adminDir, file)
      .replace(/[\\/]/g, "/")
      .replace(/page\.tsx$/, "")
      .replace(/\/$/, "");
    return rel === "" ? "/admin" : `/admin/${rel}`;
  });

  /**
   * Routes that are deliberately not in the rail. Each is a detail or edit view
   * reached from its list, or a refusal screen, and listing them would mean
   * inventing a nav entry per record type rather than one per area.
   */
  const UNLISTED = new Set([
    "/admin/forbidden", // reached by being refused, not by choosing it
    "/admin/content/new",
    "/admin/content/[id]",
    "/admin/content/[id]/edit",
    "/admin/collections/new",
    "/admin/collections/[id]/edit",
    "/admin/categories/new",
    "/admin/categories/[id]/edit",
    "/admin/designs/new",
    "/admin/designs/[id]/edit",
    "/admin/bracelets/new",
    "/admin/bracelets/[id]/edit",
    "/admin/stories/[id]",
    "/admin/communities/new",
    "/admin/communities/[id]/edit",
    "/admin/members/new",
    "/admin/members/[id]",
    "/admin/members/[id]/edit",
    "/admin/artisans/new",
    "/admin/artisans/[id]/edit",
    "/admin/impact/new",
    "/admin/impact/[id]/edit",
    "/admin/admins/new",
    "/admin/admins/[id]",
    "/admin/orders/[id]",
    "/admin/payments/[id]",
    "/admin/users/[id]",
    // Database Management is one rail entry; its tabs are reached from inside it.
    "/admin/database/explorer",
    "/admin/database/sql",
    "/admin/database/backups",
    "/admin/database/activity",
    "/admin/database/import-export"
  ]);

  test("every list-level page is either in the rail or explicitly excused", () => {
    const listed = new Set(liveAdminHrefs(ADMIN_NAV));
    const orphans = pages.filter((p) => !listed.has(p) && !UNLISTED.has(p));
    assert.deepEqual(orphans, [], `reachable by URL but absent from the rail: ${orphans.join(", ")}`);
  });

  test("nothing is excused that has since been added to the rail", () => {
    // Keeps UNLISTED honest: an entry excused here and then wired into the rail
    // should be removed, or the two lists quietly disagree.
    const listed = new Set(liveAdminHrefs(ADMIN_NAV));
    const stale = [...UNLISTED].filter((p) => listed.has(p));
    assert.deepEqual(stale, [], `excused but also listed: ${stale.join(", ")}`);
  });
});

describe("admin components only link to pages that exist", () => {
  const dirs = [
    path.join(root, "src/app/admin"),
    path.join(root, "src/components/admin")
  ];

  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) return sourceFiles(full);
      return /\.tsx?$/.test(entry) ? [full] : [];
    });
  }

  const files = dirs.flatMap(sourceFiles);

  test("admin sources were found", () => {
    assert.ok(files.length > 20, `only found ${files.length} files`);
  });

  for (const file of files) {
    const rel = path.relative(root, file);
    const source = readFileSync(file, "utf8");

    // Static addresses only. A template literal like `/admin/admins/${id}` is
    // checked by its static prefix, which is the part that has to name a route.
    const hrefs = [...source.matchAll(/["'`](\/admin[a-zA-Z0-9\-/_]*)["'`]/g)].map((m) => m[1]!);

    for (const href of new Set(hrefs)) {
      // `/admin` itself is a directory in the app router; a literal link to it
      // would be a real bug, so it is deliberately not excused.
      test(`${rel} → ${href} exists`, () => {
        assert.ok(
          existsSync(pageFor(href)) ||
            // A route handler (an API endpoint a component calls) is a valid target too.
            existsSync(pageFor(href).replace(/page\.tsx$/, "route.ts")) ||
            href === "/admin",
          `${rel} links to ${href}, which has no page`
        );
      });
    }
  }
});
