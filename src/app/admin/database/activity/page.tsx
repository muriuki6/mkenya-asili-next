import { parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import { and, count, desc, eq, like } from "drizzle-orm";
import { requirePermission } from "@/lib/admin/actor";
import { db } from "@/db/client";
import { adminAuditLog } from "@/db/schema";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Admin · Database activity" };
export const dynamic = "force-dynamic";
const PAGE = 25;
const when = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Africa/Nairobi" }).format(d);

export default async function ActivityPage({ searchParams }: { searchParams: { page?: string; action?: string } }) {
  await requirePermission("database.view", "/admin/database/activity");
  const page = parsePage(searchParams.page);
  const filter = searchParams.action && /^database\.[a-z.]+$/.test(searchParams.action) ? searchParams.action : undefined;
  const where = filter ? and(like(adminAuditLog.action, "database.%"), eq(adminAuditLog.action, filter)) : like(adminAuditLog.action, "database.%");
  const [rows, total, kinds] = await Promise.all([
    db.select().from(adminAuditLog).where(where).orderBy(desc(adminAuditLog.createdAt)).limit(PAGE).offset((page - 1) * PAGE),
    db.select({ n: count() }).from(adminAuditLog).where(where),
    db.selectDistinct({ v: adminAuditLog.action }).from(adminAuditLog).where(like(adminAuditLog.action, "database.%")).orderBy(adminAuditLog.action)
  ]);
  const n = Number(total[0]?.n ?? 0);

  return (
    <div className="space-y-4">
      <form method="get" className="flex flex-wrap items-center gap-3">
        <label className="text-[0.8rem] text-stone" htmlFor="action">Action</label>
        <select id="action" name="action" defaultValue={filter ?? ""} className="h-10 rounded-xl border border-[rgb(236_221_215)] bg-white px-3 text-[0.85rem]">
          <option value="">All database actions</option>
          {kinds.map((k) => <option key={k.v} value={k.v}>{k.v}</option>)}
        </select>
        <button className="admin-btn">Filter</button>
        <span className="text-[0.8rem] text-stone">{n} entr{n === 1 ? "y" : "ies"}</span>
      </form>
      <p className="text-[0.75rem] text-stone">Recorded in the main audit log from the day these tools were added; there is no history before that. Statements are stored (shortened) but result data never is. No request identifier is stored by the existing audit log.</p>
      {rows.length === 0 ? (
        <EmptyState title="Nothing recorded yet" body="Queries, exports and backups made from Database Management appear here." />
      ) : (
        <div className="overflow-x-auto rounded-[20px] bg-white p-4 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
          <table className="w-full min-w-[48rem] text-left text-[0.78rem]">
            <thead>
              <tr className="font-mono text-xs uppercase tracking-wider text-stone">
                <th className="px-2 py-2">When (EAT)</th><th className="px-2">Administrator</th><th className="px-2">Action</th><th className="px-2">Object</th><th className="px-2">Outcome</th><th className="px-2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 align-top">
              {rows.map((r) => {
                let v: { sql?: string; ok?: boolean; rows?: number; ms?: number; error?: string } = {};
                try { v = JSON.parse(r.newValue ?? "{}"); } catch { /* keep empty */ }
                const failed = /denied|failed|blocked|error|timeout|cancelled/.test(r.action) || v.ok === false;
                return (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap px-2 py-2.5 text-ink">{when(r.createdAt)}</td>
                    <td className="px-2 text-ink">{r.actorName}</td>
                    <td className={`px-2 font-medium ${failed ? "text-danger" : "text-brand"}`}>{r.action}</td>
                    <td className="px-2 text-ink">{r.resource ?? "—"}{r.resourceId && <span className="block font-mono text-xs text-stone">{r.resourceId}</span>}</td>
                    <td className="px-2 text-ink">{failed ? "Refused / failed" : "Succeeded"}{v.rows !== undefined && <span className="block text-stone">{v.rows} rows{v.ms !== undefined ? ` · ${v.ms} ms` : ""}</span>}</td>
                    <td className="max-w-[24rem] px-2 text-stone">{v.sql ? <code className="line-clamp-3 break-words font-mono text-xs text-ink">{v.sql}</code> : null}{v.error && <span className="block text-danger">{v.error}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} totalPages={Math.max(1, Math.ceil(n / PAGE))} basePath="/admin/database/activity" searchParams={{ action: filter }} />
    </div>
  );
}
