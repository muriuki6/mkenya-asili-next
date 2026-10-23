import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/actor";
import { db } from "@/db/client";
import { adminAuditLog } from "@/db/schema";
import { desc, count, asc } from "drizzle-orm";
import { AdminPageHeader } from "@/components/admin/AdminChrome";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { FilterBar, FilterSelect } from "@/components/admin/FilterBar";
import { AdminIcon } from "@/components/admin/AdminIcon";
import { AUDIT_RANGES, auditWhere } from "@/lib/admin/audit-query";
const dateOf = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(d);
const timeOf = (d: Date) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(d);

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

const short = (v: unknown, max = 48) => {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  if (s === undefined) return "—";
  return s.length > max ? `${s.slice(0, max)}…` : s;
};

type Change = { key: string; from?: string; to?: string };

/** Turns a before/after pair into a short list of field-level changes. */
function describeChange(oldV: unknown, newV: unknown): { changes: Change[]; extra: number; raw?: string } {
  const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
  if (isObj(oldV) || isObj(newV)) {
    const o = isObj(oldV) ? oldV : {};
    const n = isObj(newV) ? newV : {};
    const keys = Array.from(new Set([...Object.keys(o), ...Object.keys(n)])).filter(
      (k) => JSON.stringify(o[k]) !== JSON.stringify(n[k])
    );
    const changes = keys.slice(0, 4).map((k) => ({
      key: k,
      from: k in o ? short(o[k]) : undefined,
      to: k in n ? short(n[k]) : undefined
    }));
    return { changes, extra: Math.max(0, keys.length - 4) };
  }
  return { changes: [], extra: 0, raw: [oldV, newV].filter((x) => x !== null).map((x) => short(x, 120)).join(" → ") };
}

export default async function AdminAuditPage({
  searchParams
}: {
  searchParams: { page?: string; q?: string; action?: string; user?: string; range?: string };
}) {
  await requirePermission("audit.view", "/admin/audit");
  const page = Math.max(1, Number(searchParams.page ?? "1") || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const q = searchParams.q?.trim();
  const filters = { q, action: searchParams.action || undefined, user: searchParams.user || undefined, range: searchParams.range || "all" };
  const where = auditWhere(filters);

  const [rows, counted, actions, people] = await Promise.all([
    db.select().from(adminAuditLog).where(where).orderBy(desc(adminAuditLog.createdAt)).limit(PAGE_SIZE).offset(offset),
    db.select({ n: count() }).from(adminAuditLog).where(where),
    db.selectDistinct({ v: adminAuditLog.action }).from(adminAuditLog).orderBy(asc(adminAuditLog.action)),
    db.selectDistinct({ v: adminAuditLog.actorName }).from(adminAuditLog).orderBy(asc(adminAuditLog.actorName))
  ]);

  const totalCount = Number(counted[0]?.n ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div>
      <AdminPageHeader
        title="Audit log"
        description="Every recorded administrative action, in order. A denial is recorded here too, so revoked access is visible."
      />

      <div className="mt-6">
        <FilterBar
          action="/admin/audit"
          q={q}
          placeholder="Search logs…"
          trailing={
            <a
              href={`/admin/audit/export?${new URLSearchParams(Object.entries({ q, action: filters.action, user: filters.user, range: filters.range }).filter(([, v]) => !!v) as [string, string][]).toString()}`}
              className="admin-btn !min-h-[3rem] !px-6"
            >
              <AdminIcon name="download" className="h-4 w-4" />
              Export
            </a>
          }
        >
          <FilterSelect name="action" label="Action" value={filters.action} options={[{ value: "", label: "All actions" }, ...actions.map((a) => ({ value: a.v, label: a.v }))]} />
          <FilterSelect name="user" label="User" value={filters.user} options={[{ value: "", label: "All users" }, ...people.map((p) => ({ value: p.v, label: p.v }))]} />
          <FilterSelect name="range" label="Date range" value={filters.range} options={AUDIT_RANGES.map((r) => ({ value: r.value, label: r.label }))} />
        </FilterBar>
        <p className="mt-3 text-[0.8rem] text-ink/55">
          {totalCount} {totalCount === 1 ? "entry" : "entries"}{q || filters.action || filters.user || filters.range !== "all" ? " match" : ""}
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title={q ? "No entries match that" : "Nothing recorded yet"}
            body={q ? "Try a different action, person or record." : "Administrative actions appear here as they happen."}
          />
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[880px] text-left">
            <thead>
              <tr>
                {["Date & time", "User", "Action", "Resource", "Details"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-3 font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {rows.map((r) => {
                const { changes, extra, raw } = describeChange(safeParseJson(r.oldValue), safeParseJson(r.newValue));
                return (
                  <tr key={r.id} className="align-top">
                    <td className="whitespace-nowrap px-4 py-4 text-[0.8125rem] leading-relaxed text-ink">
                      {dateOf(r.createdAt)}
                      <span className="block text-[0.75rem] text-stone">{timeOf(r.createdAt)}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar name={r.actorName} initialsOf={2} className="h-8 w-8" initialsClassName="text-[0.625rem]" />
                        <span className="text-[0.8125rem] text-ink">{r.actorName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`text-[0.8125rem] font-medium ${/delete|denied|denial|disable|suspend|deactivate|revoke|remove/i.test(r.action) ? "text-danger" : "text-brand"}`}>
                        {r.action}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-[0.8125rem] text-ink">
                      <span>{r.resource ?? "—"}</span>
                      {r.resourceId && (
                        <span title={r.resourceId} className="mt-0.5 block max-w-[11rem] truncate font-mono text-[0.625rem] text-stone">
                          {r.resourceId}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-[0.75rem] leading-relaxed text-stone">
                      {changes.length === 0 && !raw && "—"}
                      {raw && <span className="break-words">{raw}</span>}
                      {changes.length > 0 && (
                        <ul className="space-y-1">
                          {changes.map((c) => (
                            <li key={c.key} className="flex flex-wrap items-baseline gap-x-1.5">
                              <span className="font-mono text-[0.625rem] uppercase tracking-wider text-ink/60">{c.key}</span>
                              {c.from !== undefined && <span className="text-stone line-through decoration-ink/25">{c.from}</span>}
                              {c.from !== undefined && c.to !== undefined && <span aria-hidden="true">→</span>}
                              {c.to !== undefined && <span className="text-ink">{c.to}</span>}
                            </li>
                          ))}
                          {extra > 0 && <li className="font-mono text-[0.625rem] text-stone">+{extra} more</li>}
                        </ul>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-6">
        <Pagination page={page} totalPages={totalPages} basePath="/admin/audit" searchParams={{ q, action: filters.action, user: filters.user, range: filters.range === "all" ? undefined : filters.range }} />
      </div>
    </div>
  );
}
