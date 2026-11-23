import { test, describe, before } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "../src/db/schema";
import {
  MAX_QUERY_LENGTH,
  MIN_SUGGEST_LENGTH,
  cleanQuery,
  containsPattern,
  escapeLike
} from "../src/lib/search-query";
import { likeEsc } from "../src/lib/search-sql";

describe("cleanQuery", () => {
  test("trims and collapses whitespace", () => {
    assert.equal(cleanQuery("  warrior   shield \n"), "warrior shield");
  });

  test("turns control characters into spaces, never into text", () => {
    assert.equal(cleanQuery("mara\u0000\u0007\u001Fbead\u007F"), "mara bead");
  });

  test("caps the length instead of rejecting", () => {
    const long = "a".repeat(500);
    assert.equal(cleanQuery(long).length, MAX_QUERY_LENGTH);
    assert.equal(MAX_QUERY_LENGTH, 80);
  });

  test("cap is applied after trimming, so leading spaces do not eat the budget", () => {
    assert.equal(cleanQuery(" ".repeat(200) + "abc"), "abc");
  });

  test("anything that is not a string becomes empty; a repeated ?q= uses the first", () => {
    assert.equal(cleanQuery(undefined), "");
    assert.equal(cleanQuery(null), "");
    assert.equal(cleanQuery(42), "");
    assert.equal(cleanQuery({ q: "x" }), "");
    assert.equal(cleanQuery([]), "");
    assert.equal(cleanQuery(["first", "second"]), "first");
    assert.equal(cleanQuery([123, "second"]), "");
  });

  test("leaves markup as plain characters for the page to escape", () => {
    assert.equal(cleanQuery("<script>alert(1)</script>"), "<script>alert(1)</script>");
  });

  test("suggestions need two characters", () => {
    assert.equal(MIN_SUGGEST_LENGTH, 2);
  });
});

describe("escapeLike / containsPattern", () => {
  test("escapes %, _ and the escape character", () => {
    assert.equal(escapeLike("100%"), "100\\%");
    assert.equal(escapeLike("a_b"), "a\\_b");
    assert.equal(escapeLike("c:\\x"), "c:\\\\x");
    assert.equal(escapeLike("plain"), "plain");
  });

  test("wraps the escaped term for a contains match", () => {
    assert.equal(containsPattern("mara"), "%mara%");
    assert.equal(containsPattern("%"), "%\\%%");
  });
});

// The real SQL helper, run on a throwaway migrated database (the project's
// own database is never opened).
const file = path.join(mkdtempSync(path.join(tmpdir(), "mk-search-")), "t.db");
const client = createClient({ url: `file:${file}` });
const db = drizzle(client, { schema });

async function names(term: string): Promise<string[]> {
  const rows = await db
    .select({ name: schema.communities.name })
    .from(schema.communities)
    .where(likeEsc(schema.communities.name, containsPattern(term)));
  return rows.map((r) => r.name).sort();
}

describe("likeEsc on a real SQLite database", () => {
  before(async () => {
    await client.execute("PRAGMA foreign_keys = OFF");
    await migrate(db, { migrationsFolder: path.join(__dirname, "../src/db/migrations") });
    const cols = (await client.execute("PRAGMA table_info(communities)")).rows
      .filter((r) => Number(r.notnull) === 1 && r.dflt_value === null)
      .map((r) => String(r.name));
    const wanted = ["Maa 100% Beads", "Maasai", "Under_score", "Underscore", "Back\\slash", "Samburu"];
    let n = 0;
    for (const name of wanted) {
      n += 1;
      const values: Record<string, unknown> = {
        id: `c${n}`,
        name,
        slug: `slug-${n}`,
        summary: "test",
        status: "ACTIVE"
      };
      // Fill any other required column with a harmless value so the test
      // does not depend on the exact shape of the table.
      for (const c of cols) if (!(c in values)) values[c] = c.endsWith("_at") ? Date.now() : "x";
      const keys = Object.keys(values);
      await client.execute({
        sql: `INSERT INTO communities (${keys.join(",")}) VALUES (${keys.map(() => "?").join(",")})`,
        args: keys.map((k) => values[k] as string | number)
      });
    }
  });

  test("an ordinary term matches case-insensitively as a substring", async () => {
    assert.deepEqual(await names("maas"), ["Maasai"]);
  });

  test("% finds a percent sign, not everything", async () => {
    assert.deepEqual(await names("%"), ["Maa 100% Beads"]);
  });

  test("_ finds an underscore, not any single character", async () => {
    assert.deepEqual(await names("_"), ["Under_score"]);
    assert.deepEqual(await names("under_s"), ["Under_score"]);
  });

  test("a backslash is matched literally", async () => {
    assert.deepEqual(await names("\\"), ["Back\\slash"]);
  });

  test("an injection-shaped term is just text", async () => {
    assert.deepEqual(await names("' OR 1=1 --"), []);
  });
});
