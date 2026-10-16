import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/actor";
import { db } from "@/db/client";
import { adminAuditLog } from "@/db/schema";
import { desc, count } from "drizzle-orm";
import { AdminPageHeader } from "@/components/admin/AdminChrome";
import { Pagination } from "@/components/ui/Pagination";
import { formatDateTime } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Audit log" };

const PAGE_SIZE = 25;

function safeParseJson(v: string | null) {
  if (!v) return null;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
}

function truncateJson(v: unknown, max = 120) {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  if (!s) return "";
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

export default async function AdminAuditPage({
  searchParams
}: {
  searchParams: { page?: string };
}) {
  await requirePermission("audit.view", "/admin/audit");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const offset = (page - 1) * PAGE_SIZE;

  const [rows, counted] = await Promise.all([
    db
      .select()
      .from(adminAuditLog)
      .orderBy(desc(adminAuditLog.createdAt))
      .limit(PAGE_SIZE)
      .offset(offset),
    db.select({ n: count() }).from(adminAuditLog)
  ]);

  const totalCount = Number(counted[0]?.n ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div>
      <AdminPageHeader
        title="Audit log"
        description="Every recorded administrative action, in order. A denial is recorded here too, so revoked access is visible."
      />
      <div className="mt-6 overflow-x-auto border border-ink/15">
        <table className="w-full min-w-[960px] divide-y divide-ink/10 text-left">
          <thead className="bg-ink/5">
            <tr>
              <th className="px-4 py-3 font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                When
              </th>
              <th className="px-4 py-3 font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                Actor
              </th>
              <th className="px-4 py-3 font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                Action
              </th>
              <th className="px-4 py-3 font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                Resource
              </th>
              <th className="px-4 py-3 font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                ID
              </th>
              <th className="px-4 py-3 font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                Before / After
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 bg-bone">
            {rows.map((r) => {
              const oldV = safeParseJson(r.oldValue);
              const newV = safeParseJson(r.newValue);
              return (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3 font-mono text-[0.6875rem] text-stone">
                    {formatDateTime(r.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-[0.8125rem] text-ink">
                    <div className="truncate">{r.actorName}</div>
                    {r.actorId && (
                      <div className="mt-0.5 truncate font-mono text-[0.5625rem] text-stone">
                        {r.actorId}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[0.75rem] text-ink">
                    <span className="rounded-[3px] bg-ink/10 px-1.5 py-0.5">{r.action}</span>
                  </td>
                  <td className="px-4 py-3 text-[0.8125rem] text-ink">{r.resource ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-[0.6875rem] text-stone">
                    {r.resourceId ? <span className="truncate">{r.resourceId}</span> : "—"}
                  </td>
                  <td className="px-4 py-3 text-[0.6875rem] leading-relaxed text-stone">
                    {oldV !== null && (
                      <div>
                        <span className="font-mono text-[0.625rem] uppercase tracking-wider text-ink/50">
                          before
                        </span>{" "}
                        {truncateJson(oldV, 140)}
                      </div>
                    )}
                    {newV !== null && (
                      <div className={oldV !== null ? "mt-1" : ""}>
                        <span className="font-mono text-[0.625rem] uppercase tracking-wider text-ink/50">
                          after
                        </span>{" "}
                        {truncateJson(newV, 140)}
                      </div>
                    )}
                    {oldV === null && newV === null && "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-6">
        <Pagination page={page} totalPages={totalPages} basePath="/admin/audit" />
      </div>
    </div>
  );
}
