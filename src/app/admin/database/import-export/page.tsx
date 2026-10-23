import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/actor";
import { listObjects } from "@/lib/admin/database/introspect";
import { ROWLESS_TABLES } from "@/lib/admin/database/sensitive";

export const metadata: Metadata = { title: "Admin · Import & export" };
export const dynamic = "force-dynamic";
const card = "rounded-[20px] bg-white p-6 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]";

export default async function ImportExportPage() {
  await requirePermission("database.view", "/admin/database/import-export");
  const tables = listObjects().filter((o) => !ROWLESS_TABLES.has(o.name));
  return (
    <div className="space-y-6">
      <section className={card}>
        <h2 className="font-display text-[1.2rem] text-ink">Export</h2>
        <p className="mt-2 max-w-prose text-[0.875rem] leading-relaxed text-stone">
          Table exports are CSV (UTF-8, opens in Excel), capped at 10,000 rows, with credential columns masked. Query results can be downloaded from the SQL console. Every export is recorded in the audit log.
        </p>
        <p className="mt-4"><a className="admin-btn inline-flex" href="/admin/database/export?schema=1">Download schema (SQL, no data)</a></p>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((t) => (
            <li key={t.name} className="flex items-center justify-between gap-2 rounded-xl border border-ink/10 px-3 py-2 text-[0.8125rem]">
              <span className="min-w-0 truncate text-ink">{t.name} <span className="text-stone">({t.rows ?? "—"})</span></span>
              <a className="flex-none text-brand underline" href={`/admin/database/export?table=${encodeURIComponent(t.name)}`}>CSV</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-[20px] border border-ink/10 bg-ivory/60 p-6">
        <h2 className="font-display text-[1.1rem] text-ink">Import: not available</h2>
        <p className="mt-2 max-w-prose text-[0.85rem] leading-relaxed text-stone">
          Importing would write to the live database, and these tools are read-only by design: they use a read-only connection and no write mode exists. A safe import (file-type and size checks, column mapping, a row-by-row preview, a transaction, duplicate protection and explicit confirmation) needs a separate write path and your approval, so no upload control is shown rather than one that does nothing. Existing records are edited through their own admin screens, which keep the business rules and audit trail intact. <Link className="underline" href="/admin/database/backups">Make a backup</Link> before any future import.
        </p>
      </section>
    </div>
  );
}
