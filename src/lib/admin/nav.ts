import type { Permission, AdminRoleKey } from "./permissions";

/**
 * The admin navigation tree.
 *
 * Written out in full, including the areas that do not exist yet, because a
 * navigation is also a statement of what the platform intends to be — and
 * because the moment a phase lands, its entries are already in the right place
 * in the right order rather than being invented then.
 *
 * `status` is honest about what is real:
 *
 *   live        a route that exists and works today
 *   coming      specified, not built. Rendered as a non-link, visibly marked,
 *               and never as a dead link that 404s when clicked
 *
 * Nothing here is inferred at runtime. A link either goes somewhere that
 * exists or is not a link.
 */

export type NavStatus = "live" | "coming";

export type AdminNavItem = {
  href?: string;
  label: string;
  /** Shown as a tooltip and on the disabled state — why it is not there yet. */
  blurb?: string;
  status: NavStatus;
  /** The permission a visitor needs; drives both the gate and the hidden state. */
  permission: Permission;
  /** Set on items that will need a second level once built. */
  note?: string;
};

/** A section heading with children. It is never itself a destination. */
export type AdminNavGroup = {
  label: string;
  /** The group is gated as a whole; a section nobody can enter is not rendered. */
  permission: Permission;
  items: AdminNavItem[];
  note?: string;
};

/** A single destination, or — with `status: "coming"` — a promised one. */
export type AdminNavLink = {
  label: string;
  href: string;
  status: NavStatus;
  permission: Permission;
  blurb?: string;
};

/**
 * A promised area that has no address yet.
 *
 * Deliberately a third shape rather than a `coming` link: an area that does not
 * exist has no URL, and inventing one now is how a navigation ends up pointing
 * at a route someone later builds for something else. When it is built, it
 * becomes a link with a real `href` in the same commit that adds the page.
 */
export type AdminNavTeaser = {
  label: string;
  status: "coming";
  permission: Permission;
  blurb: string;
  note?: string;
};

/**
 * A top-level entry is one or the other, never a half-populated blend of both.
 *
 * Modelled as a union rather than one type with everything optional because the
 * optional-blend version compiles happily when a group is written without a
 * `status` or a link is written without an `href` — and the first of those
 * renders as a section whose children are unreachable, with no error anywhere.
 * This way the compiler insists on knowing which of the two it is.
 */
export type AdminNavEntry = AdminNavGroup | AdminNavLink | AdminNavTeaser;

export const ADMIN_NAV: AdminNavEntry[] = [
  {
    label: "Dashboard",
    href: "/admin",
    status: "live",
    permission: "dashboard.view"
  },
  {
    label: "Shop",
    permission: "products.view",
    items: [
      {
        label: "Designs",
        status: "live",
        href: "/admin/designs",
        permission: "products.view",
        blurb: "Patterns, colourways and what they mean."
      },
      {
        label: "Collections",
        status: "live",
        href: "/admin/collections",
        permission: "collections.view",
        blurb: "Named groups of designs with a cover, a description and a visibility."
      },
      {
        label: "Categories",
        status: "live",
        href: "/admin/categories",
        permission: "categories.view",
        blurb: "The kind of piece a design is, used to filter the shop."
      },
      {
        label: "Pieces",
        status: "live",
        href: "/admin/bracelets",
        permission: "inventory.view",
        blurb: "The individual pieces. A design's stock is the count of its unsold pieces."
      },
      {
        label: "Story pages",
        status: "live",
        href: "/admin/stories",
        permission: "products.update",
        blurb: "What customers see after tapping a bracelet: edit the item, artisan, video and culture text per piece."
      },
      {
        label: "Stock",
        status: "live",
        href: "/admin/inventory",
        permission: "inventory.view",
        blurb: "Stock levels per design, low-stock thresholds, and the full adjustment history."
      },
      {
        label: "Orders",
        status: "live",
        href: "/admin/orders",
        permission: "orders.view",
        blurb: "Sales, fulfilment and the ledger split."
      },
      {
        label: "Returns",
        status: "live",
        href: "/admin/returns",
        permission: "returns.view",
        blurb: "Returns and exchanges, from request to restock."
      },
      {
        label: "Discounts",
        status: "live",
        href: "/admin/discounts",
        permission: "discounts.manage",
        blurb: "Discount codes with limits and dates."
      },
      {
        label: "Payments",
        status: "live",
        href: "/admin/payments",
        permission: "payments.view",
        blurb: "M-Pesa and card payments, their history, and re-checks with the provider."
      }
    ]
  },
  {
    label: "Content",
    permission: "content.view",
    items: [
      {
        label: "Stories",
        status: "live",
        href: "/admin/content",
        permission: "content.view",
        blurb: "Stories, articles, culture, heritage and destinations."
      },
      {
        label: "Featured content",
        status: "live",
        href: "/admin/featured",
        permission: "featured.view",
        blurb: "What the homepage promotes, and in what order."
      }
    ]
  },
  {
    label: "Communities",
    permission: "communities.view",
    items: [
      {
        label: "Communities",
        status: "live",
        href: "/admin/communities",
        permission: "communities.view",
        blurb: "Places, counties and their network status."
      },
      {
        label: "Members",
        status: "live",
        href: "/admin/members",
        permission: "members.view",
        blurb: "People within each community and their consent status."
      }
    ]
  },
  {
    label: "Artisans",
    href: "/admin/artisans",
    status: "live",
    permission: "artisans.view",
    blurb: "Documented makers and their profiles."
  },
  {
    label: "Artisan Applications",
    href: "/admin/artisan-applications",
    status: "live",
    permission: "artisans.view",
    blurb: "Review applications from artisans."
  },
  {
    label: "Impact",
    href: "/admin/impact",
    status: "live",
    permission: "impact.view",
    blurb: "Community initiatives and their funding."
  },
  {
    label: "Moderation",
    permission: "moderation.view",
    items: [
      {
        label: "Queue",
        status: "coming",
        permission: "moderation.view",
        blurb: "Reported content awaiting review.",
        note: "Phase 5"
      },
      {
        label: "Passports",
        status: "coming",
        permission: "passports.view",
        blurb: "Issued passports and their verification state.",
        note: "Phase 5"
      }
    ]
  },
  {
    label: "Reports",
    href: "/admin/reports",
    status: "live",
    permission: "analytics.view",
    blurb: "CSV exports of products, stock, orders, payments, refunds and customers."
  },
  {
    label: "Users",
    href: "/admin/users",
    status: "live",
    permission: "users.view",
    blurb: "Accounts and their lifecycle: verification, suspension and closure."
  },
  {
    label: "Staff",
    href: "/admin/admins",
    status: "live",
    permission: "admins.view",
    blurb: "Administrators, the roles they hold, and disabling an account."
  },
  {
    label: "Roles & access",
    href: "/admin/roles",
    status: "live",
    permission: "roles.view",
    blurb: "Which administrator holds which role, and who assigned it."
  },
  {
    label: "Profile",
    href: "/admin/profile",
    status: "live",
    permission: "profile.view",
    blurb: "Your own account, your roles, and everything they permit."
  },
  {
    label: "Audit log",
    href: "/admin/audit",
    status: "live",
    permission: "audit.view",
    blurb: "Every recorded administrative action."
  },
  {
    label: "Database Management",
    href: "/admin/database",
    status: "live",
    permission: "database.view",
    blurb: "Inspect the database, run read-only queries and manage backups."
  },
  {
    label: "Settings",
    permission: "settings.view",
    items: [
      {
        label: "General",
        status: "live",
        href: "/admin/settings",
        permission: "settings.view",
        blurb: "Business details, tax, minimum order, promotion bar, SEO, delivery methods and wording."
      },
      {
        label: "Delivery methods",
        status: "live",
        href: "/admin/settings/shipping",
        permission: "settings.view",
        blurb: "Delivery options and their charges."
      },
      {
        label: "Notification wording",
        status: "live",
        href: "/admin/settings/templates",
        permission: "settings.view",
        blurb: "The wording of order notifications."
      }
    ]
  }
];

export function isGroup(entry: AdminNavEntry): entry is AdminNavGroup {
  return "items" in entry;
}

export function isLink(entry: AdminNavEntry): entry is AdminNavLink {
  return "href" in entry;
}

/** Every live href in the tree, deepest last — used to build the sitemap. */
export function liveAdminHrefs(entries: readonly AdminNavEntry[] = ADMIN_NAV): string[] {
  const out: string[] = [];
  for (const entry of entries) {
    if (isLink(entry) && entry.status === "live") out.push(entry.href);
    if (isGroup(entry)) {
      for (const item of entry.items) {
        if (item.status === "live" && item.href) out.push(item.href);
      }
    }
  }
  return out;
}

/** The live href the current path sits inside, or null. Marks the active rail. */
export function liveAdminHref(
  entries: readonly AdminNavEntry[],
  pathname: string
): string | null {
  let found: string | null = null;
  for (const href of liveAdminHrefs(entries)) {
    if (pathname === href || pathname.startsWith(`${href}/`)) {
      if (!found || href.length > found.length) found = href;
    }
  }
  return found;
}

/**
 * Breadcrumb trail for a path, resolved from the same tree the sidebar renders.
 *
 * Derived rather than passed in by each page: a breadcrumb that disagrees with
 * the navigation is worse than no breadcrumb, and the only way to guarantee they
 * agree is to have one source.
 *
 * A detail route (`/admin/orders/abc`) gets its parent plus a humanised tail,
 * so the trail stays useful where there is no nav entry of its own.
 */
export function adminBreadcrumbs(entries: readonly AdminNavEntry[], pathname: string) {
  const crumbs: { label: string; href?: string }[] = [{ label: "Admin", href: "/admin" }];
  if (pathname === "/admin" || pathname === "/admin/") return crumbs;

  const segments = pathname.split("/").filter(Boolean); // ["admin", "orders", "abc"]

  for (const entry of entries) {
    if (isLink(entry) && (pathname === entry.href || pathname.startsWith(`${entry.href}/`))) {
      if (entry.href !== "/admin") crumbs.push({ label: entry.label, href: entry.href });
      pushTail(crumbs, entry.href, segments);
      return crumbs;
    }

    if (!isGroup(entry)) continue;

    const matched = entry.items.find(
      (i) => i.href && (pathname === i.href || pathname.startsWith(`${i.href}/`))
    );
    if (matched?.href) {
      // A child that repeats its parent's name ("Communities" inside
      // "Communities") is not worth a second crumb.
      if (entry.label.toLowerCase() !== matched.label.toLowerCase()) {
        crumbs.push({ label: entry.label });
      }
      crumbs.push({ label: matched.label, href: matched.href });
      pushTail(crumbs, matched.href, segments);
      return crumbs;
    }
  }

  return crumbs;
}

/** The part of a path below a matched entry, humanised. */
function pushTail(
  crumbs: { label: string; href?: string }[],
  href: string,
  segments: string[]
) {
  const below = href.split("/").filter(Boolean);
  const rest = segments.slice(below.length);
  for (const segment of rest) {
    // "new" and "edit" are verbs, not names; the name is the id that follows.
    if (segment === "new" || segment === "edit") continue;
    if (rest.length > 1 && segment === rest[rest.length - 1] && rest[0] === "new") {
      continue;
    }
    crumbs.push({ label: humanise(segment) });
  }
}

function humanise(segment: string) {
  const known: Record<string, string> = {
    new: "New",
    edit: "Edit"
  };
  if (known[segment]) return known[segment];
  return segment
    .replace(/[-_]/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}

/** Roles allowed to reach the admin area at all — used by the seed and the UI. */
export const ASSIGNABLE_ROLES: AdminRoleKey[] = [
  "SUPER_ADMIN",
  "SHOP_ADMIN",
  "CONTENT_ADMIN",
  "COMMUNITY_ADMIN",
  "MODERATOR",
  "SUPPORT_ADMIN",
  "ANALYTICS_ADMIN"
];
