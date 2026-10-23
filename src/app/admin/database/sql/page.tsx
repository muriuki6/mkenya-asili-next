import type { Metadata } from "next";
import { and, desc, eq, like } from "drizzle-orm";
import { requirePermission } from "@/lib/admin/actor";
import { db } from "@/db/client";
import { adminAuditLog } from "@/db/schema";
import { describeTable, listObjects } from "@/lib/admin/database/introspect";
import { listSaved } from "@/lib/admin/database/saved-queries";
import { SqlWorkspace } from "@/components/admin/database/SqlWorkspace";

export const metadata: Metadata = { title: "Admin · SQL console" };
export const dynamic = "force-dynamic";

export default async function SqlPage() {
  const actor = await requirePermission("database.view", "/admin/database/sql");
  const tables = listObjects()
    .filter((o) => !["sessions", "password_resets"].includes(o.name))
    .map((o) => ({ name: o.name, columns: describeTable(o.name).columns.map((c) => c.name) }));
  const rows = await db
    .select()
    .from(adminAuditLog)
    .where(and(eq(adminAuditLog.actorId, actor.user.id), like(adminAuditLog.action, "database.query.%")))
    .orderBy(desc(adminAuditLog.createdAt))
    .limit(20);
  const history = rows.flatMap((r) => {
    try {
      const v = JSON.parse(r.newValue ?? "{}") as { sql?: string; ok?: boolean; rows?: number; ms?: number; error?: string };
      return v.sql ? [{ at: r.createdAt.toISOString(), sql: v.sql, ok: !!v.ok, rows: v.rows, ms: v.ms, error: v.error }] : [];
    } catch {
      return [];
    }
  });
  return <SqlWorkspace tables={tables} history={history} saved={listSaved(actor.user.id)} />;
}
