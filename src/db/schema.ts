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
  index,
  type AnySQLiteColumn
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

    // ---------------------------------------------------------------------
    // Account lifecycle
    // ---------------------------------------------------------------------
    //
    // Four states rather than a boolean, because the four are genuinely
    // different and an admin needs to be able to tell them apart at a glance:
    //
    //   ACTIVE      the account works as normal
    //   UNVERIFIED  can sign in, but cannot transact — see `isVerified` below
    //   SUSPENDED   deliberately blocked, reversible, reason recorded
    //   DEACTIVATED closed. The row is kept, because orders, ledger entries
    //               and audit entries all reference it and must still read
    //               correctly. Reversible only by a super admin.
    //
    // `status` is a single source of truth rather than a set of boolean columns
    // so that "suspended and deactivated" is not a representable state.
    status: text("status").notNull().default("ACTIVE").$type<
      "ACTIVE" | "UNVERIFIED" | "SUSPENDED" | "DEACTIVATED"
    >(),

    /**
     * Identity verification, separate from `status`.
     *
     * A person can be an unverified customer, a verified artisan, or a verified
     * admin. Modelling it as its own boolean keeps "verified" meaning one thing
     * — this account is who it claims to be — instead of overloading it with
     * "can transact", which is what `status` is for.
     */
    isVerified: integer("is_verified", { mode: "boolean" }).notNull().default(false),
    verifiedAt: integer("verified_at", { mode: "timestamp" }),
    /** Who verified them. Null when seeded or self-attested at registration. */
    // A bare user id, not a foreign key: SQLite cannot add a foreign key to an
    // existing column without a full table rebuild, and the trail of who did
    // what has to outlive the account. Same reasoning as `adminAuditLog.actorId`.
    verifiedBy: text("verified_by"),

    /**
     * Why an account was suspended, and who did it.
     *
     * Free text on purpose, and required whenever a suspension is written: an
     * unexplained suspension that someone later has to undo is how a platform
     * loses the trust of the people it suspended. `suspendedBy` is null only for
     * a break-glass action taken directly in the database.
     */
    suspendedAt: integer("suspended_at", { mode: "timestamp" }),
    suspendedBy: text("suspended_by"),
    suspendedReason: text("suspended_reason"),

    deactivatedAt: integer("deactivated_at", { mode: "timestamp" }),
    deactivatedBy: text("deactivated_by"),

    /**
     * Set when an administrator account is disabled.
     *
     * A disabled admin is signed out and refused at the admin gate, but the
     * account and its audit trail are kept: entries they wrote must remain
     * attributable afterwards. This is the same reasoning as keeping a
     * deactivated customer's row, and it is why "disable" never sets `role`.
     */
    disabledAt: integer("disabled_at", { mode: "timestamp" }),
    disabledBy: text("disabled_by"),

    createdAt: createdAt(),
    // Profile fields
    avatarUrl: text("avatar_url"),
    coverImageUrl: text("cover_image_url"),
    displayName: text("display_name"),
    handle: text("handle"),
    bio: text("bio"),
    phone: text("phone"),
    location: text("location"),
    country: text("country"),
    county: text("county"),
    dateOfBirth: integer("date_of_birth", { mode: "timestamp" }),
    gender: text("gender"),
    pronouns: text("pronouns"),
    preferredLanguage: text("preferred_language").default("en").$type<"en" | "sw">(),
    preferredCurrency: text("preferred_currency").default("USD").$type<"USD" | "KES">(),
    socialInstagram: text("social_instagram"),
    socialX: text("social_x"),
    socialTikTok: text("social_tiktok"),
    socialWebsite: text("social_website"),
    favouriteCommunityId: text("favourite_community_id").references(() => communities.id, { onDelete: "set null" }),
    // Notification preferences
    notifyEmail: integer("notify_email", { mode: "boolean" }).notNull().default(true),
    notifySms: integer("notify_sms", { mode: "boolean" }).notNull().default(false),
    notifyOrderUpdates: integer("notify_order_updates", { mode: "boolean" }).notNull().default(true),
    notifyStories: integer("notify_stories", { mode: "boolean" }).notNull().default(true),
    notifyCircle: integer("notify_circle", { mode: "boolean" }).notNull().default(true),
    // Privacy
    showPublicPassport: integer("show_public_passport", { mode: "boolean" }).notNull().default(false),
    showBracelets: integer("show_bracelets", { mode: "boolean" }).notNull().default(true),
    showLocation: integer("show_location", { mode: "boolean" }).notNull().default(true),
    // Admin extras
    jobTitle: text("job_title"),
    staffBio: text("staff_bio"),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    emailIdx: uniqueIndex("users_email_idx").on(t.email),
    statusIdx: index("users_status_idx").on(t.status),
    handleIdx: uniqueIndex("users_handle_idx").on(t.handle)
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
    userId: text("user_id").references((): AnySQLiteColumn => users.id),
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
    /** Publication. Existing designs default to PUBLISHED so nothing disappears. */
    status: text("status").notNull().default("PUBLISHED").$type<"DRAFT" | "PUBLISHED" | "ARCHIVED">(),
    /** When set and in the future, a PUBLISHED design stays hidden until then. */
    publishAt: integer("publish_at", { mode: "timestamp" }),
    seoTitle: text("seo_title"),
    metaDescription: text("meta_description"),
    tags: text("tags"),
    displayOrder: integer("display_order").notNull().default(0),
    createdAt: createdAt()
  },
  (t) => ({
    slugIdx: uniqueIndex("designs_slug_idx").on(t.slug),
    communityIdx: index("designs_community_idx").on(t.communityId),
    artisanIdx: index("designs_artisan_idx").on(t.artisanId)
  })
);

/**
 * Photographs of a design.
 *
 * One row per image, ordered by `position`; the lowest position is the primary
 * image used on cards and as the first gallery frame, so "make primary" is just
 * a reorder and there is never a second flag to disagree with it.
 *
 * Pixels are stored as base64 text, the same portable approach as profile
 * pictures, and served by `/api/product-image/[id]` with long-lived caching.
 * `thumb` is a small copy made in the browser at upload time so listings and
 * the gallery strip never download the full-size file.
 */
export const designImages = sqliteTable(
  "design_images",
  {
    id: id(),
    designId: text("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    mime: text("mime").notNull().default("image/jpeg"),
    data: text("data").notNull(),
    thumb: text("thumb").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    alt: text("alt").notNull().default(""),
    position: integer("position").notNull().default(0),
    createdAt: createdAt()
  },
  (t) => ({
    designIdx: index("design_images_design_idx").on(t.designId, t.position)
  })
);

/**
 * Managed collections and categories.
 *
 * Both are names a piece or design already carries (`bracelets.collection`,
 * `designs.category`), so the shop filters keep working unchanged: these tables
 * add what a bare label cannot hold, which is a description, a cover, an order,
 * and whether the public can see it. A rename rewrites the labels in the same
 * transaction. The cover is a product photograph chosen from the catalogue, so
 * there is no second place images are uploaded; when none is chosen the page
 * falls back to the first photographed design inside it.
 */
export const collections = sqliteTable("collections", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull().unique(),
  description: text("description").notNull().default(""),
  status: text("status").notNull().default("DRAFT").$type<"DRAFT" | "PUBLISHED" | "ARCHIVED">(),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  position: integer("position").notNull().default(0),
  coverImageId: text("cover_image_id").references(() => designImages.id, { onDelete: "set null" }),
  createdAt: createdAt()
});

export const categories = sqliteTable("categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull().unique(),
  description: text("description").notNull().default(""),
  status: text("status").notNull().default("DRAFT").$type<"DRAFT" | "PUBLISHED" | "ARCHIVED">(),
  position: integer("position").notNull().default(0),
  coverImageId: text("cover_image_id").references(() => designImages.id, { onDelete: "set null" }),
  createdAt: createdAt()
});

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
    /** Previous price, shown struck through when higher than the price. */
    compareAtPriceUSD: real("compare_at_price_usd"),
    /** What the piece cost to make or buy. Visible only to finance-permitted staff. */
    costUSD: real("cost_usd"),
    size: text("size"),
    material: text("material"),
    dimensions: text("dimensions"),
    weightGrams: integer("weight_grams"),
    status: text("status").notNull().default("IN_STOCK").$type<"IN_STOCK" | "SOLD" | "ACTIVATED">(),
    ownerId: text("owner_id").references((): AnySQLiteColumn => users.id),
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
 * Order acceptance/payment uses the established four coarse values. Detailed
 * fulfilment milestones and dispatch references live in `order_tracking`;
 * payment attempts and provider confirmations live in `payments`. `paidAt` is
 * set only after a verified provider settlement or an authorized manual
 * confirmation, so an order being created never claims payment succeeded.
 */
/** currency: 'USD' | 'KES' */
export const orders = sqliteTable(
  "orders",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references((): AnySQLiteColumn => users.id),
    /** Human-friendly reference. Null only for legacy rows until migration backfill completes. */
    orderRef: text("order_ref"),
    checkoutKey: text("checkout_key"),
    status: text("status").notNull().default("PAID").$type<"PENDING" | "PAID" | "FULFILLED" | "CANCELLED">(),
    currency: text("currency").notNull().default("USD").$type<"USD" | "KES">(),
    totalAmount: real("total_amount").notNull(),
    /** Authoritative integer minor-unit snapshots; REAL columns remain for legacy readers. */
    totalAmountMinor: integer("total_amount_minor"),
    subtotalAmountMinor: integer("subtotal_amount_minor"),
    shippingAmountMinor: integer("shipping_amount_minor"),
    taxAmountMinor: integer("tax_amount_minor"),
    discountAmountMinor: integer("discount_amount_minor"),
    /** Breakdown, in the order's currency. Null on orders placed before these existed. */
    subtotalAmount: real("subtotal_amount"),
    shippingAmount: real("shipping_amount").notNull().default(0),
    taxAmount: real("tax_amount").notNull().default(0),
    discountAmount: real("discount_amount").notNull().default(0),
    discountCode: text("discount_code"),
    shippingMethodName: text("shipping_method_name"),
    shippingName: text("shipping_name").notNull(),
    shippingLine1: text("shipping_line1").notNull(),
    shippingCity: text("shipping_city").notNull(),
    shippingCountry: text("shipping_country").notNull(),
    customerEmail: text("customer_email"),
    customerName: text("customer_name"),
    customerPhone: text("customer_phone"),
    shippingCounty: text("shipping_county"),
    shippingInstructions: text("shipping_instructions"),
    /** Set only after provider settlement or an authorized manual confirmation. */
    paidAt: integer("paid_at", { mode: "timestamp" }),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    refIdx: uniqueIndex("orders_order_ref_idx").on(t.orderRef),
    checkoutKeyIdx: uniqueIndex("orders_checkout_key_idx").on(t.checkoutKey),
    userIdx: index("orders_user_idx").on(t.userId),
    statusIdx: index("orders_status_idx").on(t.status)
  })
);

/** Persistent signed-in cart. Bracelet rows represent unique, one-off inventory units. */
export const cartItems = sqliteTable(
  "cart_items",
  {
    id: id(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    braceletId: text("bracelet_id").notNull().references(() => bracelets.id, { onDelete: "cascade" }),
    createdAt: createdAt()
  },
  (t) => ({
    userBraceletIdx: uniqueIndex("cart_items_user_bracelet_idx").on(t.userId, t.braceletId),
    userIdx: index("cart_items_user_idx").on(t.userId)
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
    unitPriceMinor: integer("unit_price_minor"),
    /** Catalogue-currency price snapshot for impact accounting after later edits. */
    unitPriceUSD: real("unit_price_usd"),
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
    grantedBy: text("granted_by").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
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

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------
//
// One table for every kind of published narrative, because they share a
// lifecycle: an author drafts it, an editor reviews it, someone with
// `content.publish` decides it goes live, and it is later archived rather than
// deleted. Stories, articles, culture notes, heritage entries, destination
// guides, artisan narratives and community narratives differ in what they
// *describe* — which is what `kind` and the free-text body are for — not in how
// they are governed. Splitting them into seven tables would mean seven copies of
// the publication state machine and seven chances for them to disagree.
//
// `status` is the whole publication model. There is no separate "live" flag, so
// a record cannot be both archived and visible.

/** The kinds of content the platform publishes. */
export type ContentKind =
  | "STORY"
  | "ARTICLE"
  | "CULTURE"
  | "HERITAGE"
  | "DESTINATION"
  | "ARTISAN_STORY"
  | "COMMUNITY_STORY";

/** Draft → Published → Archived. Archived is still readable; it is just not new. */
/**
 * The publication lifecycle.
 *
 * `IN_REVIEW` and `SCHEDULED` sit between drafting and publication so that
 * `content.publish` is a decision somebody makes rather than something that
 * happens the moment a draft is saved. A scheduled entry carries its date in
 * `publishedAt`; the public queries compare that against the clock, so nothing
 * needs to run on a timer to make it appear on time.
 *
 * Stored as plain text with no CHECK constraint, so widening this union is a
 * type-level change and needs no migration.
 */
export type ContentStatus = "DRAFT" | "IN_REVIEW" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";

export const contentEntries = sqliteTable(
  "content_entries",
  {
    id: id(),
    slug: text("slug").notNull(),
    kind: text("kind").notNull().$type<ContentKind>(),
    status: text("status").notNull().default("DRAFT").$type<ContentStatus>(),
    title: text("title").notNull(),
    /** Short standfirst shown in listings and meta descriptions. */
    summary: text("summary").notNull(),
    /** The body. Stored as plain text, rendered as paragraphs. */
    body: text("body").notNull(),

    /**
     * Optional relationships.
     *
     * A destination is about a place, an artisan story is about a maker, a
     * community story is about a community. All three are nullable because most
     * content belongs to none of them, and a foreign key to the wrong one would
     * be worse than no relationship at all.
     */
    communityId: text("community_id").references(() => communities.id, { onDelete: "set null" }),
    artisanId: text("artisan_id").references(() => artisanProfiles.id, { onDelete: "set null" }),

    /** Displayed author. A free-text name, not a user id: content is credited to
     *  the person who wrote it, who may never have an account here. */
    author: text("author").notNull(),

    // ---- SEO -------------------------------------------------------------
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    /** Canonical URL when the entry is syndicated elsewhere. */
    seoCanonical: text("seo_canonical"),

    publishedAt: integer("published_at", { mode: "timestamp" }),
    createdBy: text("created_by").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    updatedBy: text("updated_by").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    slugIdx: uniqueIndex("content_entries_slug_idx").on(t.slug),
    statusIdx: index("content_entries_status_idx").on(t.status),
    kindIdx: index("content_entries_kind_idx").on(t.kind),
    publishedIdx: index("content_entries_published_idx").on(t.publishedAt)
  })
);

/**
 * Images attached to a content entry.
 *
 * `role` distinguishes the one image used in listings and social cards from the
 * rest of the gallery. Modelled as a row per image rather than a column plus a
 * JSON array so that ordering, captions and alt text are all first-class and a
 * gallery can grow without a migration.
 */
export const contentMedia = sqliteTable(
  "content_media",
  {
    id: id(),
    entryId: text("entry_id")
      .notNull()
      .references(() => contentEntries.id, { onDelete: "cascade" }),
    /** Path or URL. No uploads are performed by the application yet. */
    url: text("url").notNull(),
    alt: text("alt").notNull(),
    caption: text("caption"),
    /** 'FEATURED' is the single image used in listings; 'GALLERY' the rest. */
    role: text("role").notNull().default("GALLERY").$type<"FEATURED" | "GALLERY">(),
    position: integer("position").notNull().default(0),
    createdAt: createdAt()
  },
  (t) => ({
    entryIdx: index("content_media_entry_idx").on(t.entryId)
  })
);

/** Free-form categories, so an editor can add one without a code change. */
export const contentCategories = sqliteTable(
  "content_categories",
  {
    id: id(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: createdAt()
  },
  (t) => ({
    slugIdx: uniqueIndex("content_categories_slug_idx").on(t.slug)
  })
);

export const contentTags = sqliteTable(
  "content_tags",
  {
    id: id(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    createdAt: createdAt()
  },
  (t) => ({
    slugIdx: uniqueIndex("content_tags_slug_idx").on(t.slug)
  })
);

/** Many-to-many. An entry has many categories and many tags. */
export const contentEntryCategories = sqliteTable(
  "content_entry_categories",
  {
    entryId: text("entry_id")
      .notNull()
      .references(() => contentEntries.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => contentCategories.id, { onDelete: "cascade" })
  },
  (t) => ({
    pairIdx: uniqueIndex("content_entry_categories_pair_idx").on(t.entryId, t.categoryId),
    entryIdx: index("content_entry_categories_entry_idx").on(t.entryId)
  })
);

export const contentEntryTags = sqliteTable(
  "content_entry_tags",
  {
    entryId: text("entry_id")
      .notNull()
      .references(() => contentEntries.id, { onDelete: "cascade" }),
    tagId: text("tag_id")
      .notNull()
      .references(() => contentTags.id, { onDelete: "cascade" })
  },
  (t) => ({
    pairIdx: uniqueIndex("content_entry_tags_pair_idx").on(t.entryId, t.tagId),
    entryIdx: index("content_entry_tags_entry_idx").on(t.entryId)
  })
);

/**
 * What the homepage promotes.
 *
 * A slot names *what kind of thing* is being promoted; the id names which one.
 * That indirection is the point: the homepage asks for "the featured story" and
 * gets whatever the editors chose, so promotion is data an administrator
 * changes rather than a component someone edited. `position` orders the slots
 * that take a list.
 *
 * `entityId` is a bare string with no foreign key, because the five slot kinds
 * point at five different tables. A union column per kind would be worse: the
 * invariant "exactly one of these five is set" is not something a database can
 * check without five nullable columns and a trigger, and a mistake should be
 * caught by the action that writes it — which validates the id before writing.
 */
export const featuredSlots = sqliteTable(
  "featured_slots",
  {
    id: id(),
    /**
     * 'STORY' | 'PRODUCT' | 'ARTISAN' | 'COMMUNITY' | 'COLLECTION'
     *
     * COLLECTION is a design's collection name rather than a row id, because
     * collections are a label on the bracelet, not an entity.
     */
    slot: text("slot").notNull().$type<
      "STORY" | "PRODUCT" | "ARTISAN" | "COMMUNITY" | "COLLECTION"
    >(),
    entityId: text("entity_id").notNull(),
    /** Optional editorial note shown beside the promoted item. */
    note: text("note"),
    position: integer("position").notNull().default(0),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    setBy: text("set_by").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    slotIdx: index("featured_slots_slot_idx").on(t.slot)
  })
);

// ---------------------------------------------------------------------------
// Community membership
// ---------------------------------------------------------------------------

/**
 * A person within a community.
 *
 * Separate from `users` because a member is a real-world relationship, not an
 * account: most members will never register. `userId` is optional and unique,
 * so an account can be linked to at most one membership.
 */
export const communityMembers = sqliteTable(
  "community_members",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    userId: text("user_id").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    role: text("role").notNull().default("MEMBER").$type<"MEMBER" | "LEADER" | "MODERATOR">(),
    /** Consent to be named publicly. Nothing public reads a member without it. */
    consentGiven: integer("consent_given", { mode: "boolean" }).notNull().default(false),
    bio: text("bio"),
    joinedAt: integer("joined_at", { mode: "timestamp" }),
    createdAt: createdAt()
  },
  (t) => ({
    communityIdx: index("community_members_community_idx").on(t.communityId),
    userIdx: uniqueIndex("community_members_user_idx").on(t.userId)
  })
);

/**
 * A request from a community to join the network.
 *
 * Modelled as a queue rather than a boolean on `communities` because the
 * decision needs a trail: who asked, when, and who approved or declined it.
 * Approving creates the community; declining keeps the request with a reason.
 */
export const communityRequests = sqliteTable(
  "community_requests",
  {
    id: id(),
    communityName: text("community_name").notNull(),
    county: text("county").notNull(),
    contactName: text("contact_name").notNull(),
    contactEmail: text("contact_email").notNull(),
    summary: text("summary").notNull(),
    status: text("status").notNull().default("PENDING").$type<
      "PENDING" | "APPROVED" | "DECLINED"
    >(),
    decidedBy: text("decided_by").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    decidedAt: integer("decided_at", { mode: "timestamp" }),
    decisionNote: text("decision_note"),
    /** Set when approving created the community. */
    communityId: text("community_id").references(() => communities.id, { onDelete: "set null" }),
    createdAt: createdAt()
  },
  (t) => ({
    statusIdx: index("community_requests_status_idx").on(t.status)
  })
);

// ---------------------------------------------------------------------------
// Moderation
// ---------------------------------------------------------------------------

/**
 * One row per report, whatever it is about.
 *
 * `subjectType` and `subjectId` are a polymorphic reference rather than four
 * nullable foreign keys, for the same reason as featured slots: a queue is a
 * queue, and modelling it as "one nullable column per subject type" would make
 * "report of a comment" and "report of a user" structurally different rows
 * needing different queries. The trade is that the database cannot enforce the
 * reference, so the action that writes a report checks the subject exists.
 */
export const reports = sqliteTable(
  "reports",
  {
    id: id(),
    subjectType: text("subject_type").notNull().$type<
      "POST" | "COMMENT" | "USER" | "COMMUNITY" | "CONTENT"
    >(),
    subjectId: text("subject_id").notNull(),
    /** Free text from the reporter. Required: "spam" is not a usable report. */
    reason: text("reason").notNull(),
    detail: text("detail"),
    status: text("status").notNull().default("OPEN").$type<
      "OPEN" | "REVIEWING" | "RESOLVED" | "DISMISSED"
    >(),
    reportedBy: text("reported_by").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    assignedTo: text("assigned_to").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    resolvedBy: text("resolved_by").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    resolvedAt: integer("resolved_at", { mode: "timestamp" }),
    resolutionNote: text("resolution_note"),
    createdAt: createdAt()
  },
  (t) => ({
    statusIdx: index("reports_status_idx").on(t.status),
    subjectIdx: index("reports_subject_idx").on(t.subjectType, t.subjectId),
    createdIdx: index("reports_created_idx").on(t.createdAt)
  })
);

/**
 * Every moderation decision, kept separately from the report it closed.
 *
 * A report records what was reported; this records what was done about it. The
 * separation matters because one report can attract several actions — a warning
 * and then a suspension, say — and because a decision is the thing a reviewer
 * of the platform's conduct needs to find. Append-only, like the audit log.
 */
export const moderationActions = sqliteTable(
  "moderation_actions",
  {
    id: id(),
    reportId: text("report_id").references(() => reports.id, { onDelete: "set null" }),
    action: text("action").notNull().$type<
      "REVIEW" | "DISMISS" | "REMOVE" | "WARN" | "SUSPEND"
    >(),
    subjectType: text("subject_type").notNull(),
    subjectId: text("subject_id").notNull(),
    moderatorId: text("moderator_id").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    moderatorName: text("moderator_name").notNull(),
    note: text("note"),
    createdAt: createdAt()
  },
  (t) => ({
    reportIdx: index("moderation_actions_report_idx").on(t.reportId),
    createdIdx: index("moderation_actions_created_idx").on(t.createdAt)
  })
);

// ---------------------------------------------------------------------------
// Announcements
// ---------------------------------------------------------------------------

/**
 * A broadcast sent to users through the existing notifications table.
 *
 * The announcement itself is stored here so it can be scheduled, edited and
 * withdrawn. It does not replace `notifications`: delivery writes one ordinary
 * notification per recipient, so a recipient reads it in exactly the same place
 * and by exactly the same code path as every other message they get. Nothing
 * here is user-visible.
 *
 * There is deliberately no recurring or scheduled sending. An announcement is
 * written once and sent once, by a person.
 */
export const announcements = sqliteTable(
  "announcements",
  {
    id: id(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    /**
     * 'ALL' | 'CUSTOMERS' | 'ARTISANS' | 'ADMIN_STAFF'
     *
     * Deliberately not per-user-id. Sending is always to a whole audience, and a
     * row addressed to named individuals is a mailshot, which is not what this
     * feature is for.
     */
    audience: text("audience").notNull().default("ALL").$type<
      "ALL" | "CUSTOMERS" | "ARTISANS" | "ADMIN_STAFF"
    >(),
    sentBy: text("sent_by").references((): AnySQLiteColumn => users.id, { onDelete: "set null" }),
    sentByName: text("sent_by_name").notNull(),
    sentAt: integer("sent_at", { mode: "timestamp" }),
    /** How many notifications it actually produced, for honesty about delivery. */
    recipientCount: integer("recipient_count"),
    createdAt: createdAt()
  },
  (t) => ({
    sentIdx: index("announcements_sent_idx").on(t.sentAt)
  })
);

// ---------------------------------------------------------------------------
// Artisan Applications
// ---------------------------------------------------------------------------

export const artisanApplications = sqliteTable(
  "artisan_applications",
  {
    id: id(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    location: text("location").notNull(),
    craftSpecialty: text("craft_specialty").notNull(),
    biography: text("biography").notNull(),
    productDescription: text("product_description").notNull(),
    communityAffiliation: text("community_affiliation"),
    profilePhoto: text("profile_photo"),
    workExamples: text("work_examples"), // JSON array
    supportingPhotos: text("supporting_photos"), // JSON array
    website: text("website"),
    socialLinks: text("social_links"), // JSON array
    status: text("status")
      .notNull()
      .default("DRAFT")
      .$type<
        | "DRAFT"
        | "SUBMITTED"
        | "UNDER_REVIEW"
        | "CHANGES_REQUESTED"
        | "APPROVED"
        | "REJECTED"
        | "WITHDRAWN"
      >(),
    reviewNotes: text("review_notes"),
    reviewerId: text("reviewer_id").references(() => users.id, { onDelete: "set null" }),
    reviewerName: text("reviewer_name"),
    submittedAt: integer("submitted_at", { mode: "timestamp" }),
    reviewedAt: integer("reviewed_at", { mode: "timestamp" }),
    changesRequestedAt: integer("changes_requested_at", { mode: "timestamp" }),
    changesRequestedBy: text("changes_requested_by"),
    changesRequestedByName: text("changes_requested_by_name"),
    changesRequestedReason: text("changes_requested_reason"),
    rejectionReason: text("rejection_reason"),
    withdrawnAt: integer("withdrawn_at", { mode: "timestamp" }),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    userIdx: index("artisan_applications_user_idx").on(t.userId),
    statusIdx: index("artisan_applications_status_idx").on(t.status),
    emailIdx: index("artisan_applications_email_idx").on(t.email),
    createdIdx: index("artisan_applications_created_idx").on(t.createdAt)
  })
);


// ---------------------------------------------------------------------------
// Wishlists
// ---------------------------------------------------------------------------

export const wishlists = sqliteTable(
  "wishlists",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    designId: text("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    createdAt: createdAt()
  },
  (t) => ({
    userDesignIdx: uniqueIndex("wishlists_user_design_idx").on(t.userId, t.designId),
    userIdx: index("wishlists_user_idx").on(t.userId),
    designIdx: index("wishlists_design_idx").on(t.designId)
  })
);


// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export const productReviews = sqliteTable(
  "product_reviews",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    designId: text("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    rating: integer("rating").notNull(),
    title: text("title"),
    review: text("review").notNull(),
    isVerifiedPurchase: integer("is_verified_purchase", { mode: "boolean" }).notNull().default(false),
    isApproved: integer("is_approved", { mode: "boolean" }).notNull().default(true),
    isHidden: integer("is_hidden", { mode: "boolean" }).notNull().default(false),
    moderationReason: text("moderation_reason"),
    moderatedBy: text("moderated_by").references(() => users.id, { onDelete: "set null" }),
    moderatedAt: integer("moderated_at", { mode: "timestamp" }),
    reportedAt: integer("reported_at", { mode: "timestamp" }),
    reportedBy: text("reported_by").references(() => users.id, { onDelete: "set null" }),
    reportReason: text("report_reason"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    userDesignIdx: uniqueIndex("reviews_user_design_idx").on(t.userId, t.designId),
    designIdx: index("reviews_design_idx").on(t.designId),
    userIdx: index("reviews_user_idx").on(t.userId),
    approvedIdx: index("reviews_approved_idx").on(t.isApproved, t.isHidden)
  })
);


// ---------------------------------------------------------------------------
// Recently Viewed
// ---------------------------------------------------------------------------

export const recentlyViewed = sqliteTable(
  "recently_viewed",
  {
    id: id(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    sessionId: text("session_id"),
    designId: text("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    viewedAt: integer("viewed_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    userDesignIdx: uniqueIndex("recently_viewed_user_design_idx").on(t.userId, t.designId),
    sessionDesignIdx: uniqueIndex("recently_viewed_session_design_idx").on(t.sessionId, t.designId),
    userIdx: index("recently_viewed_user_idx").on(t.userId),
    sessionIdx: index("recently_viewed_session_idx").on(t.sessionId),
    viewedAtIdx: index("recently_viewed_viewed_at_idx").on(t.viewedAt)
  })
);


// ---------------------------------------------------------------------------
// Order Tracking
// ---------------------------------------------------------------------------

export const orderTracking = sqliteTable(
  "order_tracking",
  {
    id: id(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: text("status")
      .notNull()
      .$type<
        | "PENDING"
        | "CONFIRMED"
        | "PROCESSING"
        | "READY_FOR_DISPATCH"
        | "SHIPPED"
        | "DELIVERED"
        | "CANCELLED"
        | "RETURNED"
      >(),
    notes: text("notes"),
    trackingNumber: text("tracking_number"),
    carrier: text("carrier"),
    location: text("location"),
    estimatedDelivery: integer("estimated_delivery", { mode: "timestamp" }),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    createdByName: text("created_by_name"),
    createdAt: createdAt()
  },
  (t) => ({
    orderIdx: index("order_tracking_order_idx").on(t.orderId),
    createdIdx: index("order_tracking_created_idx").on(t.createdAt)
  })
);


// ---------------------------------------------------------------------------
// Product Availability Alerts
// ---------------------------------------------------------------------------

export const productAvailabilityAlerts = sqliteTable(
  "product_availability_alerts",
  {
    id: id(),
    designId: text("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    email: text("email"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    notifiedAt: integer("notified_at", { mode: "timestamp" }),
    createdAt: createdAt()
  },
  (t) => ({
    designUserIdx: uniqueIndex("alerts_design_user_idx").on(t.designId, t.userId),
    designIdx: index("alerts_design_idx").on(t.designId),
    activeIdx: index("alerts_active_idx").on(t.isActive)
  })
);


// ---------------------------------------------------------------------------
// Reviews Report/Moderation Enhanced
// ---------------------------------------------------------------------------

export const reviewReports = sqliteTable(
  "review_reports",
  {
    id: id(),
    reviewId: text("review_id")
      .notNull()
      .references(() => productReviews.id, { onDelete: "cascade" }),
    reportedBy: text("reported_by").references(() => users.id, { onDelete: "set null" }),
    reason: text("reason").notNull(),
    details: text("details"),
    status: text("status")
      .notNull()
      .default("OPEN")
      .$type<"OPEN" | "REVIEWING" | "RESOLVED" | "DISMISSED">(),
    moderatorId: text("moderator_id").references(() => users.id, { onDelete: "set null" }),
    moderatorName: text("moderator_name"),
    moderatorNote: text("moderator_note"),
    resolvedAt: integer("resolved_at", { mode: "timestamp" }),
    createdAt: createdAt()
  },
  (t) => ({
    reviewIdx: index("review_reports_review_idx").on(t.reviewId),
    statusIdx: index("review_reports_status_idx").on(t.status),
    createdIdx: index("review_reports_created_idx").on(t.createdAt)
  })
);


// ---------------------------------------------------------------------------
// Gift Cards
// ---------------------------------------------------------------------------

export const giftCards = sqliteTable(
  "gift_cards",
  {
    id: id(),
    code: text("code").notNull(),
    amountUSD: real("amount_usd").notNull(),
    balanceUSD: real("balance_usd").notNull(),
    purchaserId: text("purchaser_id").references(() => users.id, { onDelete: "set null" }),
    recipientEmail: text("recipient_email"),
    recipientName: text("recipient_name"),
    message: text("message"),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    isRedeemed: integer("is_redeemed", { mode: "boolean" }).notNull().default(false),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    redeemedAt: integer("redeemed_at", { mode: "timestamp" }),
    redeemedBy: text("redeemed_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt()
  },
  (t) => ({
    codeIdx: uniqueIndex("gift_cards_code_idx").on(t.code),
    activeIdx: index("gift_cards_active_idx").on(t.isActive),
    purchaserIdx: index("gift_cards_purchaser_idx").on(t.purchaserId)
  })
);

export const giftCardTransactions = sqliteTable(
  "gift_card_transactions",
  {
    id: id(),
    giftCardId: text("gift_card_id")
      .notNull()
      .references(() => giftCards.id, { onDelete: "cascade" }),
    orderId: text("order_id").references(() => orders.id, { onDelete: "set null" }),
    amountUSD: real("amount_usd").notNull(),
    type: text("type")
      .notNull()
      .$type<"PURCHASE" | "REDEMPTION" | "REFUND" | "ADJUSTMENT">(),
    note: text("note"),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt()
  },
  (t) => ({
    giftCardIdx: index("gift_card_transactions_card_idx").on(t.giftCardId),
    orderIdx: index("gift_card_transactions_order_idx").on(t.orderId)
  })
);


// ---------------------------------------------------------------------------
// Product Bundles
// ---------------------------------------------------------------------------

export const productBundles = sqliteTable(
  "product_bundles",
  {
    id: id(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull(),
    coverImage: text("cover_image"),
    bundlePriceUSD: real("bundle_price_usd"),
    isPublished: integer("is_published", { mode: "boolean" }).notNull().default(false),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    updatedBy: text("updated_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    slugIdx: uniqueIndex("product_bundles_slug_idx").on(t.slug),
    publishedIdx: index("product_bundles_published_idx").on(t.isPublished)
  })
);

export const productBundleItems = sqliteTable(
  "product_bundle_items",
  {
    id: id(),
    bundleId: text("bundle_id")
      .notNull()
      .references(() => productBundles.id, { onDelete: "cascade" }),
    designId: text("design_id")
      .notNull()
      .references(() => designs.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    createdAt: createdAt()
  },
  (t) => ({
    bundleDesignIdx: uniqueIndex("bundle_items_bundle_design_idx").on(t.bundleId, t.designId),
    bundleIdx: index("bundle_items_bundle_idx").on(t.bundleId),
    designIdx: index("bundle_items_design_idx").on(t.designId)
  })
);


// ---------------------------------------------------------------------------
// User Profiles & Addresses
// ---------------------------------------------------------------------------

export const userAddresses = sqliteTable(
  "user_addresses",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull().default("Home"),
    isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
    fullName: text("full_name").notNull(),
    phone: text("phone"),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    county: text("county"),
    postalCode: text("postal_code"),
    country: text("country").notNull().default("Kenya"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    userIdx: index("user_addresses_user_idx").on(t.userId)
  })
);


// ---------------------------------------------------------------------------
// Payments
//
// Added by migration 0009 (owner-approved, purely additive: four new tables,
// nothing existing altered). An order keeps its four statuses; its PAYMENT state
// lives here. An order becomes PAID only when a payment for it is SUCCEEDED,
// and a payment becomes SUCCEEDED only when the provider confirms it
// server-to-server (src/lib/payments/settle.ts). Amounts are integer minor
// units (cents).
// ---------------------------------------------------------------------------

export type PaymentStatusValue =
  | "INITIATED"
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED"
  | "REFUND_PENDING"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED"
  | "DISPUTED";

/** provider: 'mpesa' | 'pesapal'   method: 'MPESA' | 'CARD' */
export const payments = sqliteTable(
  "payments",
  {
    id: id(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id),
    provider: text("provider").notNull(),
    method: text("method").notNull(),
    status: text("status").notNull().default("INITIATED").$type<PaymentStatusValue>(),
    amountMinor: integer("amount_minor").notNull(),
    currency: text("currency").notNull(),
    /** KES per USD, locked when the order was priced. Null when the order was priced in KES directly. */
    fxRateToKes: real("fx_rate_to_kes"),
    /** CheckoutRequestID (M-Pesa) or order_tracking_id (Pesapal). */
    providerRef: text("provider_ref"),
    receipt: text("receipt"),
    /** e.g. 2547••••5678 — the full number is never stored. */
    payerMasked: text("payer_masked"),
    idempotencyKey: text("idempotency_key").notNull(),
    failureReason: text("failure_reason"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    providerRefIdx: uniqueIndex("payments_provider_ref_idx").on(t.provider, t.providerRef),
    idempotencyIdx: uniqueIndex("payments_idempotency_idx").on(t.idempotencyKey),
    orderIdx: index("payments_order_idx").on(t.orderId),
    statusIdx: index("payments_status_idx").on(t.status)
  })
);

/** Append-only history of every payment status change. */
export const paymentEvents = sqliteTable(
  "payment_events",
  {
    id: id(),
    paymentId: text("payment_id")
      .notNull()
      .references(() => payments.id),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    /** 'provider-query' | 'callback' | 'return' | 'admin-reverify' | 'expiry' | 'initiate' */
    source: text("source").notNull(),
    detail: text("detail"),
    createdAt: createdAt()
  },
  (t) => ({
    paymentIdx: index("payment_events_payment_idx").on(t.paymentId)
  })
);

/** Replay protection: each provider notification is recorded once. */
export const webhookReceipts = sqliteTable(
  "webhook_receipts",
  {
    id: id(),
    provider: text("provider").notNull(),
    eventKey: text("event_key").notNull(),
    receivedAt: integer("received_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    keyIdx: uniqueIndex("webhook_receipts_key_idx").on(t.provider, t.eventKey)
  })
);

/** A refund RECORD. Money is paid out with the provider or bank; this row is the accountable trace. */
export const refunds = sqliteTable(
  "refunds",
  {
    id: id(),
    paymentId: text("payment_id")
      .notNull()
      .references(() => payments.id),
    amountMinor: integer("amount_minor").notNull(),
    status: text("status").notNull().default("COMPLETED").$type<"REQUESTED" | "PROCESSING" | "COMPLETED" | "FAILED">(),
    reason: text("reason").notNull(),
    requestedBy: text("requested_by").notNull(),
    /** M-Pesa reversal / bank / provider reference of the payout. */
    providerRef: text("provider_ref"),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (t) => ({
    paymentIdx: index("refunds_payment_idx").on(t.paymentId)
  })
);


// ---------------------------------------------------------------------------
// Operations: settings, shipping, discounts, templates, returns, related items
// ---------------------------------------------------------------------------

/** Admin-controlled configuration. A key that is absent means "not configured". */
export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedBy: text("updated_by")
});

/** A way of delivering an order. Prices are USD, like the catalogue. */
export const shippingMethods = sqliteTable("shipping_methods", {
  id: id(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  priceUSD: real("price_usd").notNull(),
  /** Subtotal (USD) at or above which this method is free. Null: never free. */
  freeOverUSD: real("free_over_usd"),
  /** Comma-separated country names it serves. Null: every country. */
  countries: text("countries"),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  position: integer("position").notNull().default(0),
  createdAt: createdAt()
});

export const discountCodes = sqliteTable(
  "discount_codes",
  {
    id: id(),
    code: text("code").notNull(),
    description: text("description").notNull().default(""),
    kind: text("kind").notNull().$type<"PERCENT" | "FIXED">(),
    /** Percent (0-100) or USD, according to `kind`. */
    value: real("value").notNull(),
    minSubtotalUSD: real("min_subtotal_usd"),
    maxUses: integer("max_uses"),
    usedCount: integer("used_count").notNull().default(0),
    startsAt: integer("starts_at", { mode: "timestamp" }),
    endsAt: integer("ends_at", { mode: "timestamp" }),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt()
  },
  (t) => ({ codeIdx: uniqueIndex("discount_codes_code_idx").on(t.code) })
);

/** Admin-edited wording for customer notifications; absent key = built-in text. */
export const notificationTemplates = sqliteTable("notification_templates", {
  key: text("key").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedBy: text("updated_by")
});

export const returnRequests = sqliteTable(
  "return_requests",
  {
    id: id(),
    orderId: text("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    orderItemId: text("order_item_id").notNull().references(() => orderItems.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("RETURN").$type<"RETURN" | "EXCHANGE">(),
    reason: text("reason").notNull(),
    status: text("status").notNull().default("REQUESTED").$type<"REQUESTED" | "APPROVED" | "RECEIVED" | "REFUNDED" | "REJECTED" | "CLOSED">(),
    resolutionNote: text("resolution_note"),
    createdBy: text("created_by").notNull(),
    createdAt: createdAt(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date())
  },
  (t) => ({ orderIdx: index("return_requests_order_idx").on(t.orderId), statusIdx: index("return_requests_status_idx").on(t.status) })
);

export const designRelated = sqliteTable(
  "design_related",
  {
    designId: text("design_id").notNull().references(() => designs.id, { onDelete: "cascade" }),
    relatedDesignId: text("related_design_id").notNull().references(() => designs.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0)
  },
  (t) => ({ pk: uniqueIndex("design_related_pk").on(t.designId, t.relatedDesignId) })
);

// ---------------------------------------------------------------------------
// NFC story page: per-bracelet content written by an administrator
// ---------------------------------------------------------------------------

/**
 * What a customer sees after tapping a bracelet, where an administrator has
 * written something specific to that piece. Every column is optional: a blank
 * means "use what the design, artisan and community records already say", so a
 * piece with no row (or a half-filled one) still renders a complete page.
 * One row per bracelet; deleting the bracelet deletes its row.
 */
export const storyContent = sqliteTable("story_content", {
  braceletId: text("bracelet_id").primaryKey().references(() => bracelets.id, { onDelete: "cascade" }),
  itemName: text("item_name"),
  tagline: text("tagline"),
  welcomeMessage: text("welcome_message"),
  itemDescription: text("item_description"),
  careInstructions: text("care_instructions"),
  artisanName: text("artisan_name"),
  artisanTitle: text("artisan_title"),
  artisanYears: integer("artisan_years"),
  artisanBio: text("artisan_bio"),
  artisanStory: text("artisan_story"),
  artisanQuote: text("artisan_quote"),
  artisanVideoUrl: text("artisan_video_url"),
  /** Portrait shown on the artisan page and the "Handcrafted by" card: an https link or a /img/... path. */
  artisanPhotoUrl: text("artisan_photo_url"),
  techniques: text("techniques"),
  cultureStory: text("culture_story"),
  cultureInspiration: text("culture_inspiration"),
  culturePatterns: text("culture_patterns"),
  colourMeanings: text("colour_meanings"),
  traditionalContext: text("traditional_context"),
  impactStory: text("impact_story"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  updatedBy: text("updated_by")
});
