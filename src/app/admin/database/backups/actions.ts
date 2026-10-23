"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/admin/actor";
import { createBackup, verifyBackup } from "@/lib/admin/database/backups";
import { recordAudit } from "@/lib/admin/audit";

export type BackupState = { ok: boolean; message: string } | null;

export async function createBackupAction(_prev: BackupState): Promise<BackupState> {
  const actor = await requirePermission("database.backup", "/admin/database/backups");
  try {
    const m = await createBackup({ id: actor.user.id, name: actor.user.name });
    await recordAudit({
      actorId: actor.user.id,
      actorName: actor.user.name,
      action: "database.backup.create",
      resource: "backup",
      resourceId: m.file,
      newValue: { sizeBytes: m.sizeBytes, tables: m.tables, rows: m.rows, integrity: m.integrity, sha256: m.sha256 }
    });
    revalidatePath("/admin/database/backups");
    return {
      ok: true,
      message: `Backup ${m.file} created and verified: integrity ${m.integrity}, ${m.tables} tables, ${m.rows} rows.${m.countsMatchedLive ? "" : " Live data changed while it was being checked, so counts differ slightly from now."}`
    };
  } catch (e) {
    await recordAudit({ actorId: actor.user.id, actorName: actor.user.name, action: "database.backup.failed", resource: "backup", newValue: { error: (e as Error).message.slice(0, 300) } });
    return { ok: false, message: (e as Error).message };
  }
}

export async function verifyBackupAction(_prev: BackupState, formData: FormData): Promise<BackupState> {
  const actor = await requirePermission("database.backup", "/admin/database/backups");
  const file = String(formData.get("file") ?? "");
  const r = verifyBackup(file);
  await recordAudit({ actorId: actor.user.id, actorName: actor.user.name, action: "database.backup.verify", resource: "backup", resourceId: file, newValue: r });
  return { ok: r.ok, message: `${file}: ${r.detail}` };
}
