import "server-only";
import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  artisanProfiles, bracelets, collections, designs, inventoryMovements,
  orderItems, orders, payments, refunds, users
} from "@/db/schema";
import type { Permission } from "@/lib/admin/permissions";

export type ReportKey =
  | "products" | "stock-movements" | "orders" | "sales-summary"
  | "payments" | "refunds" | "customers" | "artisans" | "collections";

export type Report = {
  key: ReportKey;
  label: string;
  blurb: string;
  permission: Permission;
  /** Whether the from/to range applies. */
  ranged: boolean;
};

export const REPORTS: Report[] = [
  { key: "products", label: "Products and stock", blurb: "Each design with unsold, sold and activated piece counts, price range and low-stock threshold.", permission: "inventory.view", ranged: false },
  { key: "stock-movements", label: "Stock movements", blurb: "Every stock change with before/after, reason and who made it.", permission: "inventory.view", ranged: true },
  { key: "orders", label: "Orders", blurb: "Orders with status, total, currency and shipping city/country (no street address).", permission: "orders.view", ranged: true },
  { key: "sales-summary", label: "Sales summary", blurb: "Paid and fulfilled revenue per day, per currency.", permission: "orders.view", ranged: true },
  { key: "payments", label: "Payments", blurb: "Provider, status, amount, reference and failure reason (payer details masked).", permission: "payments.view", ranged: true },
  { key: "refunds", label: "Refunds", blurb: "Recorded refunds and their status.", permission: "payments.view", ranged: true },
  { key: "customers", label: "Customers", blurb: "Name, email, status and sign-up date. Personal data: every export is audited.", permission: "users.view", ranged: true },
  { key: "artisans", label: "Artisans", blurb: "Artisan profiles with pieces made and years active.", permission: "inventory.view", ranged: false },
  { key: "collections", label: "Collections", blurb: "Collections and their visibility.", permission: "collections.view", ranged: false }
];

export type Table = { columns: string[]; rows: unknown[][] };

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : "");
export function parseRange(from?: string | null, to?: string | null) {
  const f = from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? new Date(`${from}T00:00:00.000Z`) : null;
  // `to` is inclusive of the whole day.
  const t = to && /^\d{4}-\d{2}-\d{2}$/.test(to) ? new Date(new Date(`${to}T00:00:00.000Z`).getTime() + 86_400_000) : null;
  return { f, t };
}

export async function buildReport(key: ReportKey, from?: string | null, to?: string | null): Promise<Table> {
  const { f, t } = parseRange(from, to);
  const range = (col: any) => and(f ? gte(col, f) : undefined, t ? lt(col, t) : undefined);

  switch (key) {
    case "products": {
      const rows = await db
        .select({
          slug: designs.slug,
          name: designs.name,
          category: designs.category,
          low: designs.lowStockThreshold,
          inStock: sql<number>`sum(case when ${bracelets.status}='IN_STOCK' then 1 else 0 end)`,
          sold: sql<number>`sum(case when ${bracelets.status}='SOLD' then 1 else 0 end)`,
          activated: sql<number>`sum(case when ${bracelets.status}='ACTIVATED' then 1 else 0 end)`,
          minP: sql<number>`min(${bracelets.priceUSD})`,
          maxP: sql<number>`max(${bracelets.priceUSD})`
        })
        .from(designs)
        .leftJoin(bracelets, eq(bracelets.designId, designs.id))
        .groupBy(designs.id)
        .orderBy(asc(designs.name));
      return {
        columns: ["slug", "name", "category", "low_stock_threshold", "pieces_in_stock", "pieces_sold", "pieces_activated", "min_price_usd", "max_price_usd"],
        rows: rows.map((r) => [r.slug, r.name, r.category, r.low, r.inStock ?? 0, r.sold ?? 0, r.activated ?? 0, r.minP ?? "", r.maxP ?? ""])
      };
    }
    case "stock-movements": {
      const rows = await db
        .select({ m: inventoryMovements, name: designs.name })
        .from(inventoryMovements)
        .innerJoin(designs, eq(designs.id, inventoryMovements.designId))
        .where(range(inventoryMovements.createdAt))
        .orderBy(desc(inventoryMovements.createdAt));
      return {
        columns: ["date", "design", "change", "previous_qty", "new_qty", "source", "reason", "administrator"],
        rows: rows.map(({ m, name }) => [iso(m.createdAt), name, m.change, m.previousQty, m.newQty, m.source, m.reason, m.adminName])
      };
    }
    case "orders": {
      const rows = await db
        .select({ o: orders, items: sql<number>`(select count(*) from ${orderItems} where ${orderItems.orderId} = ${orders.id})` })
        .from(orders)
        .where(range(orders.createdAt))
        .orderBy(desc(orders.createdAt));
      return {
        columns: ["order_id", "date", "status", "currency", "total", "items", "ship_to_name", "ship_city", "ship_country"],
        rows: rows.map(({ o, items }) => [o.id, iso(o.createdAt), o.status, o.currency, o.totalAmount, items, o.shippingName, o.shippingCity, o.shippingCountry])
      };
    }
    case "sales-summary": {
      const day = sql<string>`strftime('%Y-%m-%d', ${orders.createdAt}, 'unixepoch')`;
      const rows = await db
        .select({ day, currency: orders.currency, n: sql<number>`count(*)`, total: sql<number>`sum(${orders.totalAmount})` })
        .from(orders)
        .where(and(sql`${orders.status} in ('PAID','FULFILLED')`, range(orders.createdAt)))
        .groupBy(day, orders.currency)
        .orderBy(desc(day));
      return { columns: ["day", "currency", "orders", "revenue"], rows: rows.map((r) => [r.day, r.currency, r.n, r.total]) };
    }
    case "payments": {
      const rows = await db.select().from(payments).where(range(payments.createdAt)).orderBy(desc(payments.createdAt));
      return {
        columns: ["payment_id", "order_id", "date", "provider", "method", "status", "amount", "currency", "provider_ref", "receipt", "payer_masked", "failure_reason"],
        rows: rows.map((p) => [p.id, p.orderId, iso(p.createdAt), p.provider, p.method, p.status, (p.amountMinor / 100).toFixed(2), p.currency, p.providerRef ?? "", p.receipt ?? "", p.payerMasked ?? "", p.failureReason ?? ""])
      };
    }
    case "refunds": {
      const rows = await db.select().from(refunds).where(range(refunds.createdAt)).orderBy(desc(refunds.createdAt));
      return {
        columns: ["refund_id", "payment_id", "date", "amount", "status", "reason", "requested_by"],
        rows: rows.map((r) => [r.id, r.paymentId, iso(r.createdAt), (r.amountMinor / 100).toFixed(2), r.status, r.reason, r.requestedBy ?? ""])
      };
    }
    case "customers": {
      const rows = await db
        .select({ id: users.id, name: users.name, email: users.email, status: users.status, verified: users.isVerified, createdAt: users.createdAt })
        .from(users)
        .where(and(eq(users.role, "CUSTOMER"), range(users.createdAt)))
        .orderBy(desc(users.createdAt));
      return {
        columns: ["user_id", "name", "email", "status", "email_verified", "joined"],
        rows: rows.map((u) => [u.id, u.name, u.email, u.status, u.verified ? "yes" : "no", iso(u.createdAt)])
      };
    }
    case "artisans": {
      const rows = await db.select().from(artisanProfiles).orderBy(asc(artisanProfiles.name));
      return {
        columns: ["name", "origin", "specialization", "years_active", "pieces_made", "countries_reached"],
        rows: rows.map((a) => [a.name, a.origin, a.specialization, a.yearsActive, a.piecesMade, a.countriesReached])
      };
    }
    case "collections": {
      const rows = await db.select().from(collections).orderBy(asc(collections.title));
      return { columns: ["title", "slug", "status", "featured", "position"], rows: rows.map((c) => [c.title, c.slug, c.status, c.featured ? "yes" : "no", c.position]) };
    }
  }
}
