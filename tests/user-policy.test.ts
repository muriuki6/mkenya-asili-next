import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import {
  grantableRoles,
  mayGrantRole,
  mayRevokeRole,
  mayTargetAccount
} from "../src/lib/admin/user-policy";

describe("mayTargetAccount", () => {
  test("prevents self-targeting for any change", () => {
    const v = mayTargetAccount({ id: "a", isSuperAdmin: true }, "a", "close");
    assert.equal(v.allowed, false);
  });

  test("allows acting on someone else", () => {
    const v = mayTargetAccount({ id: "a", isSuperAdmin: true }, "b", "suspend");
    assert.equal(v.allowed, true);
  });
});

describe("mayGrantRole", () => {
  test("only super admin can grant SUPER_ADMIN", () => {
    const v = mayGrantRole({ id: "a", isSuperAdmin: false }, "SUPER_ADMIN", "b");
    assert.equal(v.allowed, false);
  });

  test("super admin may grant SUPER_ADMIN to others", () => {
    const v = mayGrantRole({ id: "a", isSuperAdmin: true }, "SUPER_ADMIN", "b");
    assert.equal(v.allowed, true);
  });

  test("non-super cannot grant themselves anything", () => {
    const v = mayGrantRole({ id: "a", isSuperAdmin: false }, "SHOP_ADMIN", "a");
    assert.equal(v.allowed, false);
  });

  test("non-super can grant non-super roles to others", () => {
    const v = mayGrantRole({ id: "a", isSuperAdmin: false }, "SHOP_ADMIN", "b");
    assert.equal(v.allowed, true);
  });
});

describe("mayRevokeRole", () => {
  test("prevents revoking the last super admin", () => {
    const v = mayRevokeRole({ id: "a", isSuperAdmin: true }, "SUPER_ADMIN", "b", 0);
    assert.equal(v.allowed, false);
  });

  test("allows revoking when another super admin remains", () => {
    const v = mayRevokeRole({ id: "a", isSuperAdmin: true }, "SUPER_ADMIN", "b", 2);
    assert.equal(v.allowed, true);
  });

  test("only super admin may revoke SUPER_ADMIN", () => {
    const v = mayRevokeRole({ id: "a", isSuperAdmin: false }, "SUPER_ADMIN", "b", 1);
    assert.equal(v.allowed, false);
  });

  test("cannot revoke your own roles", () => {
    const v = mayRevokeRole({ id: "a", isSuperAdmin: true }, "SHOP_ADMIN", "a", 1);
    assert.equal(v.allowed, false);
  });
});

describe("grantableRoles", () => {
  test("super admin sees all roles not already held", () => {
    const list = grantableRoles({ id: "a", isSuperAdmin: true }, ["SUPER_ADMIN", "SHOP_ADMIN"]);
    assert.equal(list.includes("SUPER_ADMIN"), false);
    assert.equal(list.includes("SHOP_ADMIN"), false);
    assert(list.includes("CONTENT_ADMIN"));
  });

  test("non-super admin never sees SUPER_ADMIN", () => {
    const list = grantableRoles({ id: "a", isSuperAdmin: false }, []);
    assert.equal(list.includes("SUPER_ADMIN"), false);
  });

  test("a non-super admin still sees every other role", () => {
    // The point of the "not already held" half is to hide what the picker would
    // refuse. Filtering on super-admin status alone must not quietly narrow the
    // list for anyone else.
    const list = grantableRoles({ id: "a", isSuperAdmin: false }, ["SUPER_ADMIN"]);
    assert.deepEqual(
      [...list].sort(),
      ["ANALYTICS_ADMIN", "COMMUNITY_ADMIN", "CONTENT_ADMIN", "MODERATOR", "SHOP_ADMIN", "SUPPORT_ADMIN"]
    );
  });
});

/**
 * The role picker is drawn from `grantableRoles`, not from a second copy of the
 * rule.
 *
 * Both the new-administrator screen and the staff detail screen used to filter
 * the role list inline — once forgetting the "not already held" half, once
 * keeping it. Two copies of an authorisation rule is how they drift, and the
 * drift is invisible because the form still works; it just offers a choice the
 * server will refuse.
 */
describe("the role picker is not reimplemented at the call site", () => {
  const adminDir = path.resolve(process.cwd(), "src/app/admin");

  function pageFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) return pageFiles(full);
      return entry === "page.tsx" ? [full] : [];
    });
  }

  for (const file of pageFiles(adminDir)) {
    test(`${path.relative(adminDir, file)} delegates to grantableRoles`, () => {
      const source = readFileSync(file, "utf8");
      if (!source.includes("grantableRoles")) return; // not a role picker
      // Having the import is the point; open-coding the filter beside it is the
      // regression this is here to catch.
      assert.ok(
        !/key\s*!==\s*"SUPER_ADMIN"|"SUPER_ADMIN"\s*!==\s*key/.test(source),
        `${path.relative(adminDir, file)} open-codes the SUPER_ADMIN filter instead of calling grantableRoles`
      );
    });
  }
});
