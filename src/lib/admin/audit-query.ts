import { and, eq, gte, like, or, type SQL } from "drizzle-orm";
import { adminAuditLog } from "@/db/schema";

export const AUDIT_RANGES = [
  { value: "7", label: "Last 7 days", days: 7 },
  { value: "30", label: "Last 30 days", days: 30 },
  { value: "90", label: "Last 90 days", days: 90 },
  { value: "all", label: "All time", days: null }
] as const;

export type AuditFilters = { q?: string; action?: string; user?: string; range?: string };

/**
 * One definition of "which audit rows", shared by the page and the CSV export
 * so the file always contains exactly what the screen showed.
 */
export function auditWhere(f: AuditFilters): SQL | undefined {
  const parts: (SQL | undefined)[] = [];
  const q = f.q?.trim();
  if (q) {
    parts.push(
      or(
        like(adminAuditLog.action, `%${q}%`),
        like(adminAuditLog.actorName, `%${q}%`),
        like(adminAuditLog.resource, `%${q}%`),
        like(adminAuditLog.resourceId, `%${q}%`)
      )
    );
  }
  if (f.action) parts.push(eq(adminAuditLog.action, f.action));
  if (f.user) parts.push(eq(adminAuditLog.actorName, f.user));
  const range = AUDIT_RANGES.find((r) => r.value === f.range);
  if (range?.days) parts.push(gte(adminAuditLog.createdAt, new Date(Date.now() - range.days * 86_400_000)));
  const real = parts.filter((p): p is SQL => !!p);
  return real.length ? and(...real) : undefined;
}
