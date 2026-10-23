import type { Metadata } from "next";
import { requirePermission } from "@/lib/admin/actor";
import { can } from "@/lib/admin/permissions";
import { listBackups, BACKUP_DIR } from "@/lib/admin/database/backups";
import { bytes } from "@/lib/admin/database/introspect";
import { CreateBackup, VerifyBackup } from "@/components/admin/database/BackupControls";

export const metadata: Metadata = { title: "Admin · Database backups" };
export const dynamic = "force-dynamic";
const card = "rounded-[20px] bg-white p-6 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]";
const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(new Date(iso));

export default async function BackupsPage() {
  const actor = await requirePermission("database.view", "/admin/database/backups");
  const canBackup = can(actor.roles, "database.backup");
  const rows = listBackups();
  return (
    <div className="space-y-6">
      <section className={card}>
        <h2 className="font-display text-[1.2rem] text-ink">Create a backup</h2>
        <p className="mt-2 max-w-prose text-[0.875rem] leading-relaxed text-stone">
          Takes a consistent copy of the live database while the site keeps running, then checks the copy (SQLite integrity check and a checksum). Each backup is a new file; existing backups are never overwritten or deleted. Files are stored on the server outside the public folder{process.env.DB_BACKUP_DIR ? "" : " (data/backups)"} and are only reachable through this page.
        </p>
        <div className="mt-4">
          {canBackup ? <CreateBackup /> : <p className="text-[0.85rem] text-stone">You can view backups but your role cannot create or download them (database.backup).</p>}
        </div>
      </section>

      <section className={card}>
        <h2 className="font-display text-[1.2rem] text-ink">Backup history</h2>
        {rows.length === 0 ? (
          <p className="mt-3 text-[0.9rem] text-stone">No backups have been made from this screen yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-[0.8125rem]">
              <thead>
                <tr className="font-mono text-[0.625rem] uppercase tracking-wider text-stone">
                  <th className="py-2 pr-3">Created (EAT)</th><th className="pr-3">By</th><th className="pr-3">Size</th><th className="pr-3">Contents</th><th className="pr-3">Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10 align-top">
                {rows.map((b) => (
                  <tr key={b.file}>
                    {"createdAt" in b ? (
                      <>
                        <td className="py-2.5 pr-3 text-ink">{when(b.createdAt)}<span className="block font-mono text-[0.65rem] text-stone">{b.file}</span></td>
                        <td className="pr-3 text-ink">{b.createdBy}</td>
                        <td className="pr-3 text-ink">{bytes(b.sizeBytes)}</td>
                        <td className="pr-3 text-ink">{b.tables} tables · {b.rows.toLocaleString()} rows</td>
                        <td className="pr-3 text-ink">{b.integrity === "ok" ? "Verified" : "Failed check"}<span className="block font-mono text-[0.6rem] text-stone" title={b.sha256}>sha256 {b.sha256.slice(0, 12)}…</span></td>
                      </>
                    ) : (
                      <>
                        <td className="py-2.5 pr-3 font-mono text-[0.7rem] text-ink">{b.file}</td>
                        <td className="pr-3 text-stone">unknown</td>
                        <td className="pr-3 text-ink">{bytes(b.sizeBytes)}</td>
                        <td className="pr-3 text-stone">—</td>
                        <td className="pr-3 text-stone">No manifest</td>
                      </>
                    )}
                    <td className="space-x-3 whitespace-nowrap">
                      {canBackup && <VerifyBackup file={b.file} />}
                      {canBackup && <a className="text-[0.8rem] text-brand underline" href={`/admin/database/backups/download?file=${encodeURIComponent(b.file)}`}>Download</a>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-[20px] border border-ink/10 bg-ivory/60 p-6">
        <h2 className="font-display text-[1.1rem] text-ink">Restoring a backup</h2>
        <p className="mt-2 max-w-prose text-[0.85rem] leading-relaxed text-stone">
          Restoring is deliberately not a button. Swapping the database file under a running site can corrupt it, and a restore replaces every current record. To restore: (1) create a fresh backup of the current state; (2) stop the site; (3) copy the chosen backup file over the database file ({process.env.DATABASE_URL ? "the path in DATABASE_URL" : "dev.db"}), removing any <code>-wal</code> and <code>-shm</code> files beside it; (4) start the site and check it. Verify the backup first with the Verify link above.
        </p>
        <p className="mt-2 text-[0.75rem] text-stone">Backup folder on the server: <code>{process.env.DB_BACKUP_DIR ? "set by DB_BACKUP_DIR" : BACKUP_DIR.replace(process.cwd(), ".")}</code>. Back this folder up off the server too — a backup on the same disk does not protect against losing the disk.</p>
      </section>
    </div>
  );
}
