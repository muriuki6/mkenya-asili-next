import { desc } from "drizzle-orm";
import { db } from "@/db/client";
import { adminAuditLog } from "@/db/schema";
import { requirePermission } from "@/lib/admin/actor";
import { auditWhere } from "@/lib/admin/audit-query";

export const dynamic = "force-dynamic";

const cell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString() : String(v);
  // Spreadsheet formula injection: a cell that starts with = + - @ is data, not a formula.
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

/** The audit log as CSV, filtered exactly like the screen, newest first, capped. */
export async function GET(req: Request) {
  await requirePermission("audit.view", "/admin/audit");
  const sp = new URL(req.url).searchParams;
  const rows = await db
    .select()
    .from(adminAuditLog)
    .where(auditWhere({ q: sp.get("q") ?? undefined, action: sp.get("action") ?? undefined, user: sp.get("user") ?? undefined, range: sp.get("range") ?? undefined }))
    .orderBy(desc(adminAuditLog.createdAt))
    .limit(5000);

  const head = ["When (UTC)", "Person", "Action", "Resource", "Record id", "Before", "After"];
  const lines = [head.map(cell).join(",")];
  for (const r of rows)
    lines.push([r.createdAt, r.actorName, r.action, r.resource, r.resourceId, r.oldValue, r.newValue].map(cell).join(","));

  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="audit-log-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store"
    }
  });
}
