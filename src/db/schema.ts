// Mkenya Asili — database schema (Drizzle ORM, SQLite)
//
// SQLite is used for local development and for this deployment because it
// needs no external database server. The schema uses only portable column
// types, so moving to Postgres later means swapping the driver
// (see src/db/client.ts) and re-running `npm run db:push` — the table and
// column definitions below do not need to change in any SQLite-only way.

import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
  index
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date());

// ---------------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------------

/** role: 'CUSTOMER' | 'ARTISAN' | 'ADMIN' */
export const users = sqliteTable(
  "users",
  {
    id: id(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("CUSTOMER").$type<"CUSTOMER" | "ARTISAN" | "ADMIN">(),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    emailIdx: uniqueIndex("users_email_idx").on(t.email)
  })
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    createdAt: createdAt()
  },
  (t) => ({
    tokenIdx: uniqueIndex("sessions_token_idx").on(t.tokenHash),
    userIdx: index("sessions_user_idx").on(t.userId)
  })
);

export const passwordResets = sqliteTable(
  "password_resets",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    usedAt: integer("used_at", { mode: "timestamp" }),
    createdAt: createdAt()
  },
  (t) => ({
    tokenIdx: uniqueIndex("password_resets_token_idx").on(t.token)
  })
);

// ---------------------------------------------------------------------------
// Communities, artisans, designs
// ---------------------------------------------------------------------------

/** status: 'ACTIVE' | 'FUTURE' */
export const communities = sqliteTable("communities", {
  id: id(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  county: text("county").notNull(),
  status: text("status").notNull().default("FUTURE").$type<"ACTIVE" | "FUTURE">(),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  lat: real("lat").notNull(),
  lon: real("lon").notNull(),
  createdAt: createdAt()
}, (t) => ({
  slugIdx: uniqueIndex("communities_slug_idx").on(t.slug)
}));

export const artisanProfiles = sqliteTable(
  "artisan_profiles",
  {
    id: id(),
    userId: text("user_id").references(() => users.id),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    name: text("name").notNull(),
    origin: text("origin").notNull(),
    bio: text("bio").notNull(),
    craftHistory: text("craft_history").notNull(),
    specialization: text("specialization").notNull(),
    yearsActive: integer("years_active").notNull(),
    piecesMade: integer("pieces_made").notNull(),
    countriesReached: integer("countries_reached").notNull(),
    quote: text("quote").notNull(),
    swatchSeed: integer("swatch_seed").notNull().default(7),
    createdAt: createdAt()
  },
  (t) => ({
    communityIdx: index("artisan_community_idx").on(t.communityId),
    userIdx: uniqueIndex("artisan_user_idx").on(t.userId)
  })
);

export const designs = sqliteTable(
  "designs",
  {
    id: id(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    artisanId: text("artisan_id")
      .notNull()
      .references(() => artisanProfiles.id),
    story: text("story").notNull(),
    designInspiration: text("design_inspiration").notNull(),
    dailyLifeContext: text("daily_life_context").notNull(),
    symbolicPatterns: text("symbolic_patterns").notNull(),
    livingTradition: text("living_tradition").notNull(),
    colors: text("colors").notNull(),
    category: text("category").notNull().default("Bracelets"),
    /**
     * At or below this many unsold pieces, the design is "low stock".
     *
     * Deliberately a column on the design rather than a stock count. This
     * catalogue is one-off work: every piece is individually made, individually
     * coded and individually tagged, so a design's stock is not a number anyone
     * increments — it is the number of its `bracelets` rows still `IN_STOCK`.
     * The threshold is the only thing that has to be stored, because it is a
     * judgement an administrator makes rather than a fact about the world.
     */
    lowStockThreshold: integer("low_stock_threshold").notNull().default(2),
    createdAt: createdAt()
  },
  (t) => ({
    slugIdx: uniqueIndex("designs_slug_idx").on(t.slug),
    communityIdx: index("designs_community_idx").on(t.communityId),
    artisanIdx: index("designs_artisan_idx").on(t.artisanId)
  })
);

// ---------------------------------------------------------------------------
// Bracelets
// ---------------------------------------------------------------------------

/** status: 'IN_STOCK' | 'SOLD' | 'ACTIVATED' */
export const bracelets = sqliteTable(
  "bracelets",
  {
    id: id(),
    code: text("code").notNull(),
    designId: text("design_id")
      .notNull()
      .references(() => designs.id),
    artisanId: text("artisan_id")
      .notNull()
      .references(() => artisanProfiles.id),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    collection: text("collection").notNull().default("Heritage Collection"),
    editionNumber: integer("edition_number").notNull(),
    editionSize: integer("edition_size").notNull().default(100),
    priceUSD: real("price_usd").notNull(),
    priceKES: real("price_kes").notNull(),
    status: text("status").notNull().default("IN_STOCK").$type<"IN_STOCK" | "SOLD" | "ACTIVATED">(),
    ownerId: text("owner_id").references(() => users.id),
    createdAt: createdAt(),
    activatedAt: integer("activated_at", { mode: "timestamp" })
  },
  (t) => ({
    codeIdx: uniqueIndex("bracelets_code_idx").on(t.code),
    statusIdx: index("bracelets_status_idx").on(t.status),
    designIdx: index("bracelets_design_idx").on(t.designId)
  })
);

/**
 * Every change to a design's stock, in the order it happened.
 *
 * Append-only, and never updated or deleted: this is the record of *why* the
 * number is what it is. `previousQty` and `newQty` are both stored rather than
 * just the delta, so the ledger can be read on its own — a reader does not have
 * to replay every earlier movement to know the count at any moment, and a
 * correction is visible as its own entry instead of silently rewriting history.
 *
 * `reason` is required and free text because the honest answers are
 * unpredictable: a piece was damaged, a batch arrived, an edition was closed
 * early. Enumerating the reasons would mean inventing a category for whatever
 * the administrator actually did.
 *
 * `source` distinguishes a human decision from a consequence of something else
 * — 'SALE' movements are written by checkout, not by an administrator, and
 * conflating the two would let a sale look like a manual correction.
 *
 * No foreign key to `users` on purpose: an administrator account can be deleted,
 * and "who adjusted the stock" must still be answerable afterwards. The name is
 * denormalised for the same reason.
 */
export const inventoryMovements = sqliteTable(
  "inventory_movements",
  {
    id: id(),
    designId: text("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    /** Signed: positive added stock, negative removed it. Never zero. */
    change: integer("change").notNull(),
    previousQty: integer("previous_qty").notNull(),
    newQty: integer("new_qty").notNull(),
    /** 'ADJUSTMENT' by a person, 'SALE' when a purchase consumed a piece. */
    source: text("source").notNull().default("ADJUSTMENT").$type<"ADJUSTMENT" | "SALE">(),
    reason: text("reason").notNull(),
    /** Null for movements the system caused, such as a sale. */
    adminId: text("admin_id"),
    adminName: text("admin_name").notNull(),
    createdAt: createdAt()
  },
  (t) => ({
    designIdx: index("inventory_design_idx").on(t.designId),
    createdIdx: index("inventory_created_idx").on(t.createdAt)
  })
);

export const storyUnlocks = sqliteTable(
  "story_unlocks",
  {
    id: id(),
    braceletId: text("bracelet_id")
      .notNull()
      .references(() => bracelets.id, { onDelete: "cascade" }),
    storyKey: text("story_key").notNull(),
    unlockedAt: createdAt()
  },
  (t) => ({
    uniq: uniqueIndex("story_unlocks_unique_idx").on(t.braceletId, t.storyKey)
  })
);

export const journeyEvents = sqliteTable(
  "journey_events",
  {
    id: id(),
    braceletId: text("bracelet_id")
      .notNull()
      .references(() => bracelets.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    city: text("city").notNull(),
    country: text("country").notNull(),
    lat: real("lat").notNull(),
    lon: real("lon").notNull(),
    occurredAt: createdAt()
  },
  (t) => ({
    braceletIdx: index("journey_bracelet_idx").on(t.braceletId)
  })
);

// ---------------------------------------------------------------------------
// Orders & ledger
// ---------------------------------------------------------------------------

/**
 * status: 'PENDING' | 'PAID' | 'FULFILLED' | 'CANCELLED'
 *
 * These four are kept verbatim. They are the states the application has always
 * had, `order-actions.ts` writes them, and the account area and the admin both
 * read them. Renaming them to a richer vocabulary ("CONFIRMED", "SHIPPED") would
 * mean inventing a fulfilment process — there is no carrier integration, no
 * dispatch scan and no tracking number anywhere in this codebase, so a
 * "SHIPPED" status would be a claim nothing backs up.
 *
 * Payment is deliberately absent as a separate concept. No payment gateway is
 * integrated, so there is no provider, no transaction id and no webhook to
 * store. The `PAID` that checkout writes means "the order was accepted and the
 * pieces are committed", and the admin UI says so rather than implying money
 * moved.
 */
/** currency: 'USD' | 'KES' */
export const orders = sqliteTable(
  "orders",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    status: text("status").notNull().default("PAID").$type<"PENDING" | "PAID" | "FULFILLED" | "CANCELLED">(),
    currency: text("currency").notNull().default("USD").$type<"USD" | "KES">(),
    totalAmount: real("total_amount").notNull(),
    shippingName: text("shipping_name").notNull(),
    shippingLine1: text("shipping_line1").notNull(),
    shippingCity: text("shipping_city").notNull(),
    shippingCountry: text("shipping_country").notNull(),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    userIdx: index("orders_user_idx").on(t.userId),
    statusIdx: index("orders_status_idx").on(t.status)
  })
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: id(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    braceletId: text("bracelet_id")
      .notNull()
      .references(() => bracelets.id),
    unitPrice: real("unit_price").notNull(),
    createdAt: createdAt()
  },
  (t) => ({
    orderIdx: index("order_items_order_idx").on(t.orderId)
  })
);

/** bucket: 'ARTISAN' | 'PLATFORM' | 'COMMUNITY' */
export const ledgerEntries = sqliteTable(
  "ledger_entries",
  {
    id: id(),
    orderItemId: text("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "cascade" }),
    bucket: text("bucket").notNull().$type<"ARTISAN" | "PLATFORM" | "COMMUNITY">(),
    amountUSD: real("amount_usd").notNull(),
    createdAt: createdAt()
  },
  (t) => ({
    bucketIdx: index("ledger_bucket_idx").on(t.bucket)
  })
);

/** status: 'PLANNING' | 'ACTIVE' | 'COMPLETE' */
export const impactInitiatives = sqliteTable(
  "impact_initiatives",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    title: text("title").notNull(),
    description: text("description").notNull(),
    partner: text("partner").notNull(),
    status: text("status").notNull().default("PLANNING").$type<"PLANNING" | "ACTIVE" | "COMPLETE">(),
    targetDate: integer("target_date", { mode: "timestamp" }).notNull(),
    amountUSD: real("amount_usd").notNull().default(0),
    createdAt: createdAt()
  },
  (t) => ({
    communityIdx: index("impact_community_idx").on(t.communityId)
  })
);

// ---------------------------------------------------------------------------
// Asili Circle
// ---------------------------------------------------------------------------

export const circleMemberships = sqliteTable(
  "circle_memberships",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: createdAt(),
    points: integer("points").notNull().default(0)
  },
  (t) => ({
    userIdx: uniqueIndex("circle_user_idx").on(t.userId)
  })
);

/** status: 'EARNED' | 'PENDING' | 'REDEEMED' */
export const rewardEvents = sqliteTable(
  "reward_events",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    points: integer("points").notNull(),
    status: text("status").notNull().default("EARNED").$type<"EARNED" | "PENDING" | "REDEEMED">(),
    createdAt: createdAt()
  },
  (t) => ({
    userIdx: index("reward_user_idx").on(t.userId)
  })
);

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

/** type: 'ORDER' | 'REWARD' | 'IMPACT' | 'SYSTEM' */
export const notifications = sqliteTable(
  "notifications",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull().default("SYSTEM").$type<"ORDER" | "REWARD" | "IMPACT" | "SYSTEM">(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt()
  },
  (t) => ({
    userIdx: index("notif_user_idx").on(t.userId, t.isRead)
  })
);

export const schemaSql = sql``; // placeholder export to keep drizzle-kit happy on empty diffs

// ---------------------------------------------------------------------------
// Administration
// ---------------------------------------------------------------------------
//
// Three tables, and the separation between them is the whole design.
//
// `admin_roles` is a catalogue: one row per role the platform recognises. It
// holds no permissions of its own — a role's authority is derived from the
// permission registry in src/lib/admin/permissions.ts, so changing what a role
// can do is a code review rather than a data migration. The rows exist so a
// role has a stable id to be assigned, revoked, displayed and logged against.
//
// `admin_user_roles` is the assignment, and it is deliberately many-to-many: an
// administrator who both curates content and moderates reviews holds two roles,
// and losing one does not mean losing the other. It is the only table that
// decides anything, and it is read on the server for every admin request.
//
// This is separate from `users.role`, which stays the coarse gate the middleware
// and the public account area already understand: "may this account enter the
// admin area at all". Granularity lives here.

/** key: 'SUPER_ADMIN' | 'SHOP_ADMIN' | 'CONTENT_ADMIN' | 'COMMUNITY_ADMIN'
 *      | 'MODERATOR' | 'SUPPORT_ADMIN' | 'ANALYTICS_ADMIN' */
export const adminRoles = sqliteTable(
  "admin_roles",
  {
    id: id(),
    key: text("key")
      .notNull()
      .$type<
        | "SUPER_ADMIN"
        | "SHOP_ADMIN"
        | "CONTENT_ADMIN"
        | "COMMUNITY_ADMIN"
        | "MODERATOR"
        | "SUPPORT_ADMIN"
        | "ANALYTICS_ADMIN"
      >(),
    label: text("label").notNull(),
    description: text("description").notNull(),
    createdAt: createdAt()
  },
  (t) => ({
    keyIdx: uniqueIndex("admin_roles_key_idx").on(t.key)
  })
);

export const adminUserRoles = sqliteTable(
  "admin_user_roles",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: text("role_id")
      .notNull()
      .references(() => adminRoles.id, { onDelete: "cascade" }),
    /**
     * Who granted it. Nullable because a role can be granted by the seed (no
     * actor) or directly in the database during a break-glass recovery — the
     * audit log records the grant either way.
     */
    grantedBy: text("granted_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt()
  },
  (t) => ({
    userIdx: index("admin_user_roles_user_idx").on(t.userId),
    roleIdx: index("admin_user_roles_role_idx").on(t.roleId),
    pairIdx: uniqueIndex("admin_user_roles_pair_idx").on(t.userId, t.roleId)
  })
);

/**
 * Every consequential administrative action, in the order it happened.
 *
 * Append-only by convention. `oldValue`/`newValue` hold JSON snapshots of the
 * record before and after a change, which is what makes an entry reviewable
 * without replaying it. `ip` and `userAgent` are captured at the request edge
 * and are nullable because a mutation triggered by a background job or a
 * console command has no address to record.
 *
 * Nothing sensitive belongs in the payload: `recordAudit` in
 * src/lib/admin/audit.ts redacts password, token, secret and hash keys before
 * anything is written.
 */
export const adminAuditLog = sqliteTable(
  "admin_audit_log",
  {
    id: id(),
    /**
     * The administrator who acted. Deliberately NOT a foreign key with a
     * cascade: an audit trail that vanishes when the account is deleted is not
     * a trail. The id and the name are denormalised into the row so the entry
     * still reads correctly after the account is gone.
     */
    actorId: text("actor_id"),
    actorName: text("actor_name").notNull(),
    /** A dotted verb, e.g. 'session.login', 'community.update'. */
    action: text("action").notNull(),
    /** The table or entity class acted on, e.g. 'community'. */
    resource: text("resource"),
    /** Primary key of the affected record, when there is one. */
    resourceId: text("resource_id"),
    oldValue: text("old_value"),
    newValue: text("new_value"),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: createdAt()
  },
  (t) => ({
    createdIdx: index("admin_audit_created_idx").on(t.createdAt),
    actorIdx: index("admin_audit_actor_idx").on(t.actorId),
    resourceIdx: index("admin_audit_resource_idx").on(t.resource, t.resourceId)
  })
);
