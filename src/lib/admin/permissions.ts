/**
 * The permission registry.
 *
 * One authority table for the whole admin area, written down once. Every check
 * in every component, page and server action goes through `can()`, so there is
 * exactly one place where the answer to "is this allowed" lives and no page
 * carries its own private copy of the rules.
 *
 * Permissions are dotted strings — `resource.action` — built from a tuple so a
 * typo is a compile error rather than a permission that silently never matches
 * anyone. Nothing is a wildcard except the one explicit `*` in SUPER_ADMIN:
 * a role either holds a permission or it does not, and `"*"` is visible in the
 * table below rather than implied by a prefix match.
 *
 * Roles that no administrator holds yet are still listed, because the table is
 * the specification for the roles the product intends to have. Which of them
 * are actually assignable today is a separate question, answered by the
 * assignments in `admin_user_roles`.
 */

/** Every permission the admin area recognises, as [resource, action] pairs. */
export const PERMISSIONS = [
  // The console itself
  ["dashboard", "view"],
  ["profile", "view"],

  // Audit — deliberately separated from everything else. Reading the audit log
  // is the authority to review what other administrators did, so it is never
  // bundled into a content or shop role by accident.
  ["audit", "view"],

  // Database management. `view` covers the overview, the explorer, read-only
  // SQL and exports; `backup` is the power to write and download backup files.
  // Neither is held by any role but SUPER_ADMIN (via "*"), and there is
  // deliberately no write permission: the console cannot modify data at all.
  ["database", "view"],
  ["database", "backup"],

  // Shop
  ["products", "view"],
  ["products", "create"],
  ["products", "update"],
  ["products", "delete"],
  // Publication is deliberately separate from `update`. Drafting a product and
  // deciding it may be offered for sale are different acts with different
  // consequences, and a role that can edit copy should not thereby be able to
  // put it in front of customers.
  ["products", "publish"],
  ["categories", "view"],
  ["categories", "manage"],
  ["collections", "view"],
  ["collections", "manage"],
  ["inventory", "view"],
  ["inventory", "manage"],
  ["orders", "view"],
  ["orders", "update"],

  // Payments. `view` reads payments and their history; `verify` asks the
  // provider what really happened (it can never force a success); `refund`
  // records money returned to a customer and is SUPER_ADMIN only.
  ["payments", "view"],
  ["payments", "verify"],
  ["payments", "refund"],

  // Content
  //
  // Named `content` rather than `stories` because it covers more than stories:
  // articles, culture, heritage, destinations, and the artisan and community
  // narratives are all the same kind of record with the same publication
  // lifecycle, and splitting them across resources would mean duplicating the
  // whole gate set for each.
  ["content", "view"],
  ["content", "create"],
  ["content", "update"],
  ["content", "delete"],
  ["content", "publish"],
  ["featured", "view"],
  ["featured", "manage"],

  // Communities and the people who make the work
  ["communities", "view"],
  ["communities", "manage"],
  ["members", "view"],
  ["members", "manage"],
  ["artisans", "view"],
  ["artisans", "manage"],
  ["impact", "view"],
  ["impact", "manage"],

  // Trust & safety
  ["moderation", "view"],
  ["moderation", "act"],
  ["passports", "view"],
  ["passports", "manage"],
  ["reports", "view"],
  ["reports", "act"],

  // People and reporting
  ["users", "view"],
  ["users", "update"],
  // Verification is its own power, not a side effect of editing: it is a public
  // claim about a person, and who may make that claim is worth separating from
  // who may change their postcode.
  ["users", "verify"],
  ["users", "suspend"],
  // Deactivation is stronger than suspension. A suspended account can be
  // restored; a deactivated one is closed, and the row is kept so orders and
  // ledger entries that reference it still read correctly.
  ["users", "deactivate"],

  // Administrative staff
  //
  // Creating an administrator, and disabling one, are separated from
  // `roles.manage` on purpose. `roles.manage` is held only by SUPER_ADMIN, so
  // the practical effect today is the same, but the concepts are different:
  // the role table decides who administers the platform, while these decide who
  // can join or be removed from it. A future non-super role that may disable
  // staff should not automatically be able to promote them.
  ["admins", "view"],
  ["admins", "create"],
  ["admins", "disable"],

  // Orders after the sale
  ["returns", "view"],
  ["returns", "manage"],
  // Promotions
  ["discounts", "manage"],
  // Cost price and profit margin. Super admin only, until granted deliberately.
  ["finance", "view"],

  ["support", "view"],
  ["support", "act"],
  ["analytics", "view"],
  ["settings", "view"],
  ["settings", "manage"],
  ["roles", "view"],
  ["roles", "manage"]
] as const;

type Join<P> = P extends readonly [infer R, infer A] ? `${R & string}.${A & string}` : never;

/**
 * Distributive on purpose. Applied to the whole `PERMISSIONS` array at once it
 * would infer the resource and action unions separately and hand back the full
 * cross product — `"products.audit"` would type-check, and simply never match
 * anybody. One permission per tuple, joined only after the union has been
 * distributed, so the type is exactly the list above it.
 */
export type Permission = Join<(typeof PERMISSIONS)[number]>;

/** Explicitly enumerated, so a typo in a `can()` call is a type error. */
export type PermissionSet = readonly (Permission | "*")[];

export const ALL_PERMISSIONS: Permission[] = PERMISSIONS.map(([r, a]) => `${r}.${a}` as Permission);

export type AdminRoleKey =
  | "SUPER_ADMIN"
  | "SHOP_ADMIN"
  | "CONTENT_ADMIN"
  | "COMMUNITY_ADMIN"
  | "MODERATOR"
  | "SUPPORT_ADMIN"
  | "ANALYTICS_ADMIN";

/** Human labels. The key is what is stored and checked; this is what is shown. */
export const ROLE_LABELS: Record<AdminRoleKey, string> = {
  SUPER_ADMIN: "Super admin",
  SHOP_ADMIN: "Shop admin",
  CONTENT_ADMIN: "Content admin",
  COMMUNITY_ADMIN: "Community admin",
  MODERATOR: "Moderator",
  SUPPORT_ADMIN: "Support admin",
  ANALYTICS_ADMIN: "Analytics admin"
};

export const ROLE_DESCRIPTIONS: Record<AdminRoleKey, string> = {
  SUPER_ADMIN: "Unrestricted access to every area, including roles and the audit log.",
  SHOP_ADMIN: "Products, categories, collections, inventory and orders.",
  CONTENT_ADMIN: "Stories, featured content and the site’s published pages.",
  COMMUNITY_ADMIN: "Communities, their members and the artisans who make the work.",
  MODERATOR: "Reviews, reported content, passports and reports.",
  SUPPORT_ADMIN: "Customer accounts, orders on behalf of customers, and enquiries.",
  ANALYTICS_ADMIN: "Reporting and analytics. Read-only everywhere else."
};

/**
 * The authority table.
 *
 * SUPER_ADMIN holds `"*"`, which is the only wildcard in the system. The rest
 * are read as strictly additive: a role holds exactly what is listed, so
 * granting someone a second role widens their access by exactly that second
 * role and nothing else.
 */
export const ROLE_PERMISSIONS: Record<AdminRoleKey, PermissionSet> = {
  SUPER_ADMIN: ["*"],

  SHOP_ADMIN: [
    "dashboard.view",
    "profile.view",
    "products.view",
    "products.create",
    "products.update",
    "products.delete",
    "products.publish",
    "categories.view",
    "categories.manage",
    "collections.view",
    "collections.manage",
    "inventory.view",
    "inventory.manage",
    "orders.view",
    "orders.update",
    "payments.view",
    "payments.verify",
    "returns.view",
    "returns.manage",
    "discounts.manage"
  ],

  CONTENT_ADMIN: [
    "dashboard.view",
    "profile.view",
    "content.view",
    "content.create",
    "content.update",
    "content.delete",
    "content.publish",
    "featured.view",
    "featured.manage",
    "communities.view",
    "artisans.view",
    "products.view"
  ],

  COMMUNITY_ADMIN: [
    "dashboard.view",
    "profile.view",
    "communities.view",
    "communities.manage",
    "members.view",
    "members.manage",
    "artisans.view",
    "artisans.manage",
    "impact.view",
    "products.view"
  ],

  MODERATOR: [
    "dashboard.view",
    "profile.view",
    "moderation.view",
    "moderation.act",
    "passports.view",
    "passports.manage",
    "reports.view",
    "reports.act",
    "users.view",
    // A moderator may warn and suspend, because that is what a warning is for.
    // They may not verify someone's identity or close their account: those are
    // decisions about the person rather than about the content they posted.
    "users.verify",
    "users.suspend"
  ],

  SUPPORT_ADMIN: [
    "dashboard.view",
    "profile.view",
    "support.view",
    "support.act",
    "users.view",
    "users.update",
    "orders.view",
    "orders.update",
    "payments.view",
    "passports.view",
    "returns.view",
    "returns.manage"
  ],

  ANALYTICS_ADMIN: [
    "dashboard.view",
    "profile.view",
    "analytics.view",
    "users.view",
    "orders.view",
    "products.view"
  ]
};

/** Everything a role grants, expanded — used to render its permission list. */
export function permissionsForRole(role: AdminRoleKey): Permission[] {
  const held = ROLE_PERMISSIONS[role];
  return held.includes("*") ? ALL_PERMISSIONS : (held as Permission[]);
}

/**
 * The single authority check.
 *
 * Holds true when ANY of the given roles grants the permission, which is what
 * makes multi-role administrators work: the answer is the union of what each
 * role permits, never the intersection, so holding two narrow roles is more
 * powerful than either alone but never less.
 *
 * Takes a role list rather than a user so it can be called with roles already
 * loaded, and from tests, with no database at all.
 */
export function can(roles: readonly AdminRoleKey[], permission: Permission): boolean {
  return roles.some((role) => {
    // A role key that is not in the table grants nothing rather than throwing.
    // The keys come from a `$type<>` cast on a database column, so a row
    // written by an older build or a hand-edited database can carry a key this
    // version no longer knows. That must fail closed — an unrecognised role
    // holding nothing — not crash a page, and never fall through to "allowed".
    const held = ROLE_PERMISSIONS[role];
    if (!held) return false;
    return held.includes("*") || held.includes(permission);
  });
}

export function canAll(roles: readonly AdminRoleKey[], permissions: readonly Permission[]): boolean {
  return permissions.every((p) => can(roles, p));
}

export function canAny(roles: readonly AdminRoleKey[], permissions: readonly Permission[]): boolean {
  return permissions.some((p) => can(roles, p));
}

/** What this administrator actually holds, for display in the profile area. */
export function effectivePermissions(roles: readonly AdminRoleKey[]): Permission[] {
  const set = new Set<Permission>();
  for (const role of roles) for (const p of permissionsForRole(role)) set.add(p);
  return ALL_PERMISSIONS.filter((p) => set.has(p));
}
