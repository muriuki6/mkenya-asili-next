import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, gte, like, ne } from "drizzle-orm";
import { requirePermission } from "@/lib/admin/actor";
import { can } from "@/lib/admin/permissions";
import { db } from "@/db/client";
import { adminAuditLog } from "@/db/schema";
import { overview, bytes } from "@/lib/admin/database/introspect";
import { listBackups } from "@/lib/admin/database/backups";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Admin · Database Management" };
export const dynamic = "force-dynamic";

const when = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(d);

function Stat({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return (
    <div className="admin-stat">
      <p className="font-mono text-[0.625rem] uppercase tracking-wider text-stone">{label}</p>
      <p className="mt-1.5 font-display text-[1.6rem] leading-none text-ink">{value}</p>
      {note && <p className="mt-2 text-[0.75rem] text-stone">{note}</p>}
    </div>
  );
}

export default async function DatabaseOverviewPage() {
  const actor = await requirePermission("database.view", "/admin/database");

  let o: ReturnType<typeof overview> | null = null;
  let failure: string | null = null;
  try {
    o = overview();
  } catch (e) {
    failure = e instanceof Error ? e.message : "The database could not be opened.";
  }
  if (!o) {
    return <EmptyState title="The database could not be inspected" body={`${failure} The site itself is unaffected.`} />;
  }

  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const [okRow, failRow, recentQueries, recentOps, firstLog] = await Promise.all([
    db.select({ n: count() }).from(adminAuditLog).where(and(eq(adminAuditLog.action, "database.query.run"), gte(adminAuditLog.createdAt, since))),
    db.select({ n: count() }).from(adminAuditLog).where(and(like(adminAuditLog.action, "database.query.%"), ne(adminAuditLog.action, "database.query.run"), gte(adminAuditLog.createdAt, since))),
    db.select().from(adminAuditLog).where(like(adminAuditLog.action, "database.query.%")).orderBy(desc(adminAuditLog.createdAt)).limit(5),
    db.select().from(adminAuditLog).where(like(adminAuditLog.action, "database.%")).orderBy(desc(adminAuditLog.createdAt)).limit(6),
    db.select({ at: adminAuditLog.createdAt }).from(adminAuditLog).where(like(adminAuditLog.action, "database.%")).orderBy(adminAuditLog.createdAt).limit(1)
  ]);
  const ok = Number(okRow[0]?.n ?? 0);
  const bad = Number(failRow[0]?.n ?? 0);
  const backups = listBackups();
  const last = backups.find((b): b is Exclude<typeof b, { orphan: true }> => "createdAt" in b);
  const tables = o.objects.filter((x) => x.type === "table");
  const canBackup = can(actor.roles, "database.backup");

  return (
    <div className="space-y-8">
      <section aria-label="Connection" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Engine" value={`${o.engine} ${o.version}`} note={`Driver ${o.driver}`} />
        <Stat label="Connection" value="Connected" note={`${o.file} · journal ${o.journal.toUpperCase()}`} />
        <Stat label="Tables / views" value={`${o.tables} / ${o.views}`} note={`${o.indexes} indexes`} />
        <Stat label="Size on disk" value={bytes(o.sizeBytes)} note={o.walBytes ? `+ ${bytes(o.walBytes)} write-ahead log` : undefined} />
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="rounded-[20px] bg-white p-6 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-[1.15rem] text-ink">Tables</h2>
            <p className="text-[0.75rem] text-stone">{o.totalRows.toLocaleString()} rows in total · counts are exact</p>
          </div>
          <div className="mt-4 max-h-[26rem] overflow-auto">
            <table className="w-full text-left text-[0.8125rem]">
              <thead>
                <tr className="font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 text-right">Rows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {tables.map((t) => (
                  <tr key={t.name}>
                    <td className="py-2 pr-4">
                      <Link className="text-ink hover:text-brand" href={`/admin/database/explorer?table=${encodeURIComponent(t.name)}`}>
                        {t.name}
                      </Link>
                    </td>
                    <td className="py-2 text-right font-mono text-ink">{t.rows === null ? "—" : t.rows.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-[20px] bg-white p-6 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
            <h2 className="font-display text-[1.15rem] text-ink">Backups</h2>
            {last ? (
              <p className="mt-3 text-[0.875rem] leading-relaxed text-ink">
                Last verified backup: <strong>{when(new Date(last.createdAt))}</strong> by {last.createdBy} · {bytes(last.sizeBytes)} · integrity {last.integrity}.
              </p>
            ) : (
              <p className="mt-3 text-[0.875rem] leading-relaxed text-stone">No backup has been made from this screen yet.</p>
            )}
            <p className="mt-2 text-[0.75rem] text-stone">{backups.length} backup file{backups.length === 1 ? "" : "s"} stored outside the public folder.</p>
            <Link href="/admin/database/backups" className="admin-btn mt-4 inline-flex">
              {canBackup ? "Manage backups" : "View backups"}
            </Link>
          </div>

          <div className="rounded-[20px] bg-white p-6 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
            <h2 className="font-display text-[1.15rem] text-ink">Query statistics · last 30 days</h2>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
              <div><dt className="text-[0.7rem] uppercase tracking-wider text-stone">Run</dt><dd className="font-display text-[1.4rem] text-ink">{ok + bad}</dd></div>
              <div><dt className="text-[0.7rem] uppercase tracking-wider text-stone">Succeeded</dt><dd className="font-display text-[1.4rem] text-ink">{ok}</dd></div>
              <div><dt className="text-[0.7rem] uppercase tracking-wider text-stone">Refused / failed</dt><dd className="font-display text-[1.4rem] text-brand">{bad}</dd></div>
            </dl>
            <p className="mt-3 text-[0.75rem] text-stone">
              {firstLog[0] ? `Counted from ${when(firstLog[0].at)}, when database activity logging began.` : "Database activity logging starts with the first action; there is no earlier history."}
            </p>
          </div>

          <div className="rounded-[20px] border border-ink/10 bg-ivory/60 p-6">
            <h2 className="font-display text-[1.05rem] text-ink">Write mode: disabled</h2>
            <p className="mt-2 text-[0.8125rem] leading-relaxed text-stone">
              The SQL console and explorer use a read-only connection, so INSERT, UPDATE, DELETE, DROP and schema changes cannot run from here. Enabling edits would need a separate, approved design.
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-[20px] bg-white p-6 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
        <h2 className="font-display text-[1.15rem] text-ink">Recent database activity</h2>
        {recentOps.length === 0 ? (
          <p className="mt-3 text-[0.875rem] text-stone">Nothing yet. Queries, exports and backups made from this section are recorded here.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/10">
            {recentOps.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-[0.8125rem]">
                <span><span className="font-medium text-brand">{r.action}</span> <span className="text-stone">by {r.actorName}</span></span>
                <span className="font-mono text-[0.7rem] text-stone">{when(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
        {recentQueries.length > 0 && <p className="mt-3 text-[0.75rem] text-stone"><Link className="underline" href="/admin/database/activity">Full activity log →</Link></p>}
      </section>
    </div>
  );
}
