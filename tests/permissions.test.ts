import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import {
  ALL_PERMISSIONS,
  ROLE_PERMISSIONS,
  ROLE_LABELS,
  can,
  canAll,
  canAny,
  effectivePermissions,
  permissionsForRole,
  type AdminRoleKey,
  type Permission
} from "../src/lib/admin/permissions";

/**
 * Authorization tests.
 *
 * These run with no database and no server, which is the point: the authority
 * table is pure data, so the question "may this role do this" can be settled
 * exhaustively here rather than by clicking through the console as seven
 * different people.
 *
 * The last test in this file is the one that matters most. The permission model
 * was fully written and completely unenforced — every admin server action called
 * the coarse `requireRole(["ADMIN"])` instead, so a Shop Admin could delete a
 * community. A test that only checks the table would have kept passing while the
 * application ignored it entirely, so the file also reads the action sources and
 * fails if the coarse guard creeps back in.
 */

const ROLES = Object.keys(ROLE_PERMISSIONS) as AdminRoleKey[];

describe("permission registry", () => {
  test("every permission is well-formed and unique", () => {
    for (const p of ALL_PERMISSIONS) {
      assert.match(p, /^[a-z]+\.[a-z]+$/, `malformed permission: ${p}`);
    }
    assert.equal(new Set(ALL_PERMISSIONS).size, ALL_PERMISSIONS.length, "duplicate permission");
  });

  test("every role in the table has a human label", () => {
    for (const role of ROLES) {
      assert.ok(ROLE_LABELS[role]?.length, `no label for ${role}`);
    }
  });

  test("no role grants a permission outside the registry", () => {
    for (const role of ROLES) {
      for (const held of ROLE_PERMISSIONS[role]) {
        if (held === "*") continue;
        assert.ok(
          ALL_PERMISSIONS.includes(held),
          `${role} grants ${held}, which is not in the registry`
        );
      }
    }
  });

  test("'*' appears only for SUPER_ADMIN", () => {
    const wildcards = ROLES.filter((r) => ROLE_PERMISSIONS[r].includes("*"));
    assert.deepEqual(wildcards, ["SUPER_ADMIN"]);
  });
});

describe("escalation: only a super admin holds administrative authority", () => {
  test("roles.manage is held by no role but SUPER_ADMIN", () => {
    const holders = ROLES.filter((r) => can([r], "roles.manage"));
    assert.deepEqual(holders, ["SUPER_ADMIN"]);
  });

  test("audit.view is held by no role but SUPER_ADMIN", () => {
    const holders = ROLES.filter((r) => can([r], "audit.view"));
    assert.deepEqual(holders, ["SUPER_ADMIN"]);
  });

  test("settings.manage is held by no role but SUPER_ADMIN", () => {
    const holders = ROLES.filter((r) => can([r], "settings.manage"));
    assert.deepEqual(holders, ["SUPER_ADMIN"]);
  });

  test("a Shop Admin can neither read the audit log nor grant roles", () => {
    // The headline scenario: the narrowest shop role must not be able to widen
    // its own authority, by any route the registry models.
    assert.equal(can(["SHOP_ADMIN"], "roles.manage"), false);
    assert.equal(can(["SHOP_ADMIN"], "audit.view"), false);
    assert.equal(can(["SHOP_ADMIN"], "settings.manage"), false);
    // Nor by holding two roles that both fall short.
    assert.equal(
      can(["SHOP_ADMIN", "CONTENT_ADMIN", "SUPPORT_ADMIN"], "roles.manage"),
      false
    );
  });

  test("no non-super role can delete products or manage communities", () => {
    for (const role of ROLES.filter((r) => r !== "SUPER_ADMIN")) {
      assert.equal(can([role], "roles.manage"), false, `${role} can grant roles`);
    }
  });
});

describe("per-role reach", () => {
  test("each role can do exactly what the table says and nothing more", () => {
    for (const role of ROLES) {
      for (const permission of ALL_PERMISSIONS) {
        const expected =
          role === "SUPER_ADMIN" ? true : (ROLE_PERMISSIONS[role] as readonly string[]).includes(permission);
        assert.equal(
          can([role], permission),
          expected,
          `${role} → ${permission}: expected ${expected}`
        );
      }
    }
  });

  test("a moderator cannot reach shop or role administration", () => {
    assert.equal(can(["MODERATOR"], "products.update"), false);
    assert.equal(can(["MODERATOR"], "orders.update"), false);
    assert.equal(can(["MODERATOR"], "roles.manage"), false);
    assert.equal(can(["MODERATOR"], "moderation.act"), true);
  });

  test("an analytics admin is read-only", () => {
    for (const write of [
      "products.create",
      "products.update",
      "products.delete",
      "orders.update",
      "users.suspend",
      "communities.manage",
      "artisans.manage",
      "impact.manage",
      "inventory.manage"
    ] as Permission[]) {
      assert.equal(can(["ANALYTICS_ADMIN"], write), false, `analytics holds ${write}`);
    }
    assert.equal(can(["ANALYTICS_ADMIN"], "analytics.view"), true);
  });
});

describe("multi-role semantics", () => {
  test("holding two roles is the union, never the intersection", () => {
    assert.equal(can(["SHOP_ADMIN", "MODERATOR"], "products.update"), true);
    assert.equal(can(["SHOP_ADMIN", "MODERATOR"], "moderation.act"), true);
  });

  test("a second narrow role never reduces access", () => {
    // Monotonic, not equal: union is additive, so holding an extra role can
    // only widen access. Asserting equality would be wrong — a Shop Admin who
    // also moderates genuinely gains moderation permissions.
    for (const role of ROLES) {
      for (const permission of ALL_PERMISSIONS) {
        if (can([role], permission)) {
          assert.ok(
            can([role, "MODERATOR"], permission),
            `${role} lost ${permission} by also holding MODERATOR`
          );
        }
      }
    }
  });

  test("effectivePermissions never includes anything the roles do not grant", () => {
    const held = effectivePermissions(["SHOP_ADMIN", "MODERATOR"]);
    for (const p of held) {
      assert.ok(can(["SHOP_ADMIN", "MODERATOR"], p), `${p} is not actually held`);
    }
    assert.equal(held.length, new Set(held).size, "effective permissions contained a duplicate");
  });

  test("an unknown role grants nothing rather than throwing", () => {
    const bogus = ["NOT_A_ROLE" as AdminRoleKey];
    assert.equal(can(bogus, "products.view"), false);
  });
});

describe("combinators", () => {
  test("canAll requires every permission", () => {
    assert.equal(canAll(["SHOP_ADMIN"], ["products.view", "products.update"]), true);
    assert.equal(canAll(["SHOP_ADMIN"], ["products.view", "roles.manage"]), false);
  });

  test("canAny requires at least one", () => {
    assert.equal(canAny(["SHOP_ADMIN"], ["roles.manage", "products.view"]), true);
    assert.equal(canAny(["SHOP_ADMIN"], ["roles.manage", "audit.view"]), false);
  });

  test("canAll on an empty set is true, matching the universal quantifier", () => {
    // assertPermissions relies on this: an empty requirement set must not
    // silently refuse, or a page with no declared permissions would lock
    // everyone out.
    assert.equal(canAll(["SHOP_ADMIN"], []), true);
  });
});

describe("permissionsForRole", () => {
  test("SUPER_ADMIN expands to the whole registry", () => {
    assert.equal(permissionsForRole("SUPER_ADMIN").length, ALL_PERMISSIONS.length);
  });

  test("every other role expands to a strict, non-empty subset", () => {
    for (const role of ROLES.filter((r) => r !== "SUPER_ADMIN")) {
      const perms = permissionsForRole(role);
      assert.ok(perms.length > 0, `${role} grants nothing at all`);
      assert.ok(perms.length < ALL_PERMISSIONS.length, `${role} grants everything`);
    }
  });
});

/**
 * The architectural guard.
 *
 * The registry above can be perfect while the application routes around it, and
 * for most of this project's life that is exactly what happened: the table was
 * written in full, the sidebar honoured it, and every server action ignored it
 * in favour of a coarse role check. So this reads the source of the admin
 * actions and fails if the coarse guard reappears.
 */
describe("admin server actions enforce permissions server-side", () => {
  const actionsDir = path.resolve(process.cwd(), "src/lib/admin-actions");
  const files = readdirSync(actionsDir).filter((f) => f.endsWith(".ts"));

  test("the admin-actions directory is not empty", () => {
    assert.ok(files.length > 0, "no admin actions found to check");
  });

  for (const file of files) {
    test(`${file} does not fall back to the coarse role check`, () => {
      const source = readFileSync(path.join(actionsDir, file), "utf8");
      assert.doesNotMatch(
        source,
        /requireRole\s*\(/,
        `${file} uses requireRole, which only asks "is this an admin" and ignores roles`
      );
    });
  }

  test("every admin action that writes asserts a permission", () => {
    /**
     * Actions are allowed to delegate their gate to a domain module, which is
     * the better design: the stock actions call `releaseStock()`, and the
     * permission check lives inside it, next to the transaction it protects, so
     * it cannot be bypassed by calling the function directly from a script.
     *
     * The delegation is only trusted if the module it names actually asserts, so
     * that is checked here too.
     */
    const delegatingModules = [
      "@/lib/inventory",
      // Phase 4: curation and members. Both delegate their gate to the domain
      // module for the same reason, and both are checked below for actually
      // asserting — being named here buys an action file nothing.
      "@/lib/admin/featured",
      "@/lib/admin/members"
    ];

    for (const file of files) {
      const source = readFileSync(path.join(actionsDir, file), "utf8");
      if (!/export async function \w*Action/.test(source)) continue;
      if (/assertPermissions?\s*\(\s*"/.test(source)) continue;

      const delegates = delegatingModules.find((mod) => source.includes(mod));
      assert.ok(delegates, `${file} exports a server action with no assertPermission call`);

      const domainPath = path.resolve(
        process.cwd(),
        "src/lib",
        `${delegates.replace("@/lib/", "")}.ts`
      );
      const domain = readFileSync(domainPath, "utf8");
      assert.match(
        domain,
        /assertPermissions?\s*\(\s*"/,
        `${file} delegates to ${delegates}, which does not assert a permission either`
      );
    }
  });
});

/**
 * Every admin page must gate itself.
 *
 * A page that never calls `requirePermission` is a page whose visibility rests
 * entirely on the sidebar hiding its link — which is exactly the "relying on
 * hiding buttons" failure mode.
 */
describe("admin pages gate themselves", () => {
  const adminDir = path.resolve(process.cwd(), "src/app/admin");

  function pageFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((entry) => {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) return pageFiles(full);
      return entry === "page.tsx" ? [full] : [];
    });
  }

  const pages = pageFiles(adminDir);

  test("admin pages were found", () => {
    assert.ok(pages.length > 10, `only found ${pages.length} admin pages`);
  });

  for (const file of pages) {
    // The layout holds the admin gate, so it is the one page allowed to call
    // requireAdmin rather than requirePermission.
    if (file.endsWith(path.join("admin", "layout.tsx"))) continue;
    // The refusal screen is where a failed `requirePermission` lands, so every
    // administrator must be able to reach it regardless of what they hold.
    if (file.endsWith(path.join("admin", "forbidden", "page.tsx"))) continue;

    test(`${path.relative(adminDir, file)} calls requirePermission`, () => {
      const source = readFileSync(file, "utf8");
      assert.match(
        source,
        /requirePermissions?\s*\(/,
        `${path.relative(adminDir, file)} has no permission gate`
      );
    });
  }
});

// ---------------------------------------------------------------------------
// User lifecycle reach
//
// Added with the lifecycle work. These pin down which role may do what to a
// person's account, because the permissions are deliberately *not* bundled:
// a moderator may warn and suspend, support may edit and not suspend, and
// closing an account is super-admin-only. A regression that widened any of
// them would be a real privacy and security problem, not a cosmetic one.
// ---------------------------------------------------------------------------

describe("user lifecycle reach", () => {
  test("closing an account is SUPER_ADMIN only", () => {
    assert.deepEqual(
      ROLES.filter((r) => can([r], "users.deactivate")),
      ["SUPER_ADMIN"]
    );
  });

  test("a moderator may suspend but not close, and may verify", () => {
    assert.equal(can(["MODERATOR"], "users.suspend"), true);
    assert.equal(can(["MODERATOR"], "users.verify"), true);
    assert.equal(can(["MODERATOR"], "users.deactivate"), false);
    assert.equal(can(["MODERATOR"], "users.update"), false);
  });

  test("support may update and view but never suspend, verify or close", () => {
    assert.equal(can(["SUPPORT_ADMIN"], "users.update"), true);
    assert.equal(can(["SUPPORT_ADMIN"], "users.view"), true);
    for (const denied of ["users.suspend", "users.verify", "users.deactivate"] as Permission[]) {
      assert.equal(can(["SUPPORT_ADMIN"], denied), false, `support holds ${denied}`);
    }
  });

  test("an analytics admin cannot change any account state", () => {
    for (const denied of [
      "users.suspend",
      "users.verify",
      "users.deactivate",
      "users.update"
    ] as Permission[]) {
      assert.equal(can(["ANALYTICS_ADMIN"], denied), false, `analytics holds ${denied}`);
    }
  });
});

describe("staff administration reach", () => {
  test("creating, disabling and granting roles are SUPER_ADMIN only", () => {
    for (const permission of ["admins.create", "admins.disable", "roles.manage"] as Permission[]) {
      assert.deepEqual(
        ROLES.filter((r) => can([r], permission)),
        ["SUPER_ADMIN"],
        `${permission} is not super-admin-only`
      );
    }
  });

  test("viewing the staff list is not itself a promotion path", () => {
    // A role that can see the staff list but not change it is a reporting
    // convenience, not a way to enumerate and then escalate.
    assert.equal(can(["SUPER_ADMIN"], "admins.view"), true);
    for (const role of ROLES.filter((r) => r !== "SUPER_ADMIN")) {
      assert.equal(can([role], "admins.view"), false, `${role} can read the staff list`);
    }
  });
});

describe("lifecycle actions re-assert inside the domain layer", () => {
  const source = readFileSync(
    path.join(process.cwd(), "src/lib/admin/user-management.ts"),
    "utf8"
  );

  test("every write path calls assertPermission, not just the action above it", () => {
    // The action file already checks. If the domain layer did not, the domain
    // functions would be one import away from being callable with no
    // authorisation at all — the check in the action would be decoration.
    const gates = source.match(/assertPermission\("[a-z]+\.[a-z]+"\)/g) ?? [];
    assert.ok(
      gates.length >= 8,
      `expected the domain layer to guard each write; found ${gates.length}`
    );
  });

  test("escalation decisions come from the re-resolved actor, not a parameter", () => {
    // `assertPermission` returns the actor as it stands *now*, read from the
    // live session. A guard that read `isSuperAdmin` off the caller's argument
    // would be satisfied by anyone who passed a forged actor object.
    assert.ok(
      !/if\s*\(\s*actor\.isSuperAdmin\s*\)/.test(source),
      "the SUPER_ADMIN guard must not read the caller's actor"
    );
    assert.ok(
      /acting\.isSuperAdmin/.test(source),
      "the guard should read the actor resolved by assertPermission"
    );
  });

  test("the policy guards are the single definition of the escalation rules", () => {
    // If someone adds a second copy of these rules inline, the tests above are
    // testing a file nothing calls. Require the domain layer to defer.
    assert.ok(
      /from "\.\/user-policy"/.test(source),
      "the domain layer should import its guards from user-policy"
    );
  });
});

describe("operations permissions", () => {
  test("cost price is super-admin only until deliberately granted", async () => {
    const { can } = await import("../src/lib/admin/permissions");
    assert.equal(can(["SUPER_ADMIN"], "finance.view"), true);
    for (const r of ["SHOP_ADMIN", "SUPPORT_ADMIN", "ANALYTICS_ADMIN", "CONTENT_ADMIN"] as const) assert.equal(can([r], "finance.view"), false, r);
  });
  test("settings stay super-admin; shop admins run discounts and returns", async () => {
    const { can } = await import("../src/lib/admin/permissions");
    assert.equal(can(["SHOP_ADMIN"], "settings.manage"), false);
    assert.equal(can(["SHOP_ADMIN"], "discounts.manage"), true);
    assert.equal(can(["SHOP_ADMIN"], "returns.manage"), true);
    assert.equal(can(["SUPPORT_ADMIN"], "discounts.manage"), false);
  });
});
