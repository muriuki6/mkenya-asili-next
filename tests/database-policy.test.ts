import { test, describe } from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { checkReadOnlySql, locateError } from "../src/lib/admin/database/sql-policy";
import { toCsv, csvCell } from "../src/lib/admin/database/csv";
import { can } from "../src/lib/admin/permissions";

describe("SQL console policy", () => {
  const ok = ["select 1", "SELECT * FROM users;", "with a as (select 1) select * from a", "explain query plan select 1", "pragma table_info(users)", "select replace(name,'a','b') from users -- note", "select 'a;b' as x"];
  for (const q of ok) test(`allows: ${q}`, () => assert.equal(checkReadOnlySql(q).ok, true));

  const bad: [string, RegExp][] = [
    ["delete from users", /read-only/i],
    ["drop table users", /read-only/i],
    ["update users set name='x'", /read-only/i],
    ["insert into users values (1)", /read-only/i],
    ["select 1; select 2", /one statement/i],
    ["select 1; drop table users", /one statement/i],
    ["attach database 'x.db' as x", /not supported|not permitted/i],
    ["select * from (select 1) where 1 /* */ ; attach 'x' as y", /one statement|ATTACH/i],
    ["pragma journal_mode = delete", /cannot be set/i],
    ["pragma writable_schema", /allow-list/i],
    ["vacuum into 'x'", /read-only/i],
    ["select load_extension('x')", /LOAD_EXTENSION/i],
    ["select password_hash from users", /credentials/i],
    ['select "token_hash" from sessions', /credentials/i],
    ["select * from password_resets", /credentials/i],
    ["", /enter a query/i]
  ];
  for (const [q, re] of bad) test(`refuses: ${q || "(empty)"}`, () => {
    const r = checkReadOnlySql(q);
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.reason, re);
  });

  test("keywords inside strings and comments do not trigger refusal", () => {
    assert.equal(checkReadOnlySql("select 'drop table x' as s -- delete from y").ok, true);
  });

  test("locates a syntax error line", () => {
    assert.deepEqual(locateError("select\nfrom frm", 'near "frm": syntax error'), { line: 2, column: 6 });
  });
});

describe("read-only connection is the real control", () => {
  test("SQLite refuses writes on a readonly handle even if the policy were bypassed", () => {
    const path = `${process.env.TMPDIR ?? "/tmp"}/ro-test-${process.pid}.db`;
    const w = new Database(path);
    w.exec("create table t(a); insert into t values (1)");
    w.close();
    const r = new Database(path, { readonly: true });
    assert.throws(() => r.prepare("delete from t").run(), /readonly/i);
    assert.throws(() => r.prepare("drop table t").run(), /readonly/i);
    r.close();
    require("node:fs").rmSync(path, { force: true });
  });
});

describe("CSV export", () => {
  test("neutralises spreadsheet formulas", () => {
    assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)");
    assert.equal(csvCell("+1"), "'+1");
    assert.equal(csvCell(5), "5");
  });
  test("quotes commas, quotes and newlines", () => {
    assert.equal(csvCell('a,"b"'), '"a,""b"""');
    assert.match(toCsv(["a"], [["x\ny"]]), /"x\ny"/);
  });
});

describe("database permissions", () => {
  test("only SUPER_ADMIN holds database permissions", () => {
    assert.equal(can(["SUPER_ADMIN"], "database.view"), true);
    assert.equal(can(["SUPER_ADMIN"], "database.backup"), true);
    for (const r of ["SHOP_ADMIN", "CONTENT_ADMIN", "COMMUNITY_ADMIN", "MODERATOR", "SUPPORT_ADMIN", "ANALYTICS_ADMIN"] as const) {
      assert.equal(can([r], "database.view"), false, r);
      assert.equal(can([r], "database.backup"), false, r);
    }
  });
});
