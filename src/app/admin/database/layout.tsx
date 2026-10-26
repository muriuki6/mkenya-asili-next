import { requirePermission } from "@/lib/admin/actor";
import { AdminPageHeader } from "@/components/admin/AdminChrome";
import { DbTabs } from "@/components/admin/database/DbTabs";
import { isLocalFileDb } from "@/db/client";

export default async function DatabaseLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("database.view", "/admin/database");
  if (!isLocalFileDb()) {
    return (
      <div>
        <AdminPageHeader title="Database Management" description="Your site is connected to a hosted database (Turso)." />
        <DbTabs />
        <div className="mt-6 max-w-2xl rounded-lg border border-line bg-paper p-6 text-sm text-stone">
          <p>
            The file-based tools on these pages (backups, explorer, read-only SQL, export) work on a local SQLite file and are
            switched off while the site uses a hosted database. They cannot open a remote database safely.
          </p>
          <p className="mt-3">
            Use your Turso dashboard or the <code>turso</code> command line to inspect data and to take or restore backups
            (point-in-time recovery depends on your Turso plan).
          </p>
        </div>
      </div>
    );
  }
  return (
    <div>
      <AdminPageHeader
        title="Database Management"
        description="Inspect the live database, run read-only queries and keep verified backups. Nothing here can change your data."
      />
      <DbTabs />
      <div className="mt-6">{children}</div>
    </div>
  );
}
