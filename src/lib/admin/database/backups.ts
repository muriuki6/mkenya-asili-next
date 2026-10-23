import "server-only";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import Database from "better-sqlite3";
import { DB_PATH, quoteIdent } from "./connection";

/**
 * Real backups of the live database.
 *
 * Written with SQLite's online backup API, so the copy is consistent even while
 * the site is serving requests (a plain file copy of a WAL database is not). The
 * folder is OUTSIDE `public/` and is never served by a URL; the only way to get
 * a file out is the permission-checked download route. Nothing here deletes or
 * overwrites a backup, and nothing here restores one.
 */
export const BACKUP_DIR = process.env.DB_BACKUP_DIR ?? path.join(process.cwd(), "data", "backups");

export type BackupManifest = {
  file: string;
  createdAt: string;
  createdBy: string;
  createdById: string;
  sizeBytes: number;
  sha256: string;
  tables: number;
  rows: number;
  integrity: string;
  /** Row counts matched the live database at the moment the copy finished. */
  countsMatchedLive: boolean;
};

export const BACKUP_NAME = /^backup-\d{8}-\d{6}-[a-f0-9]{6}\.db$/;

function sha256(file: string): string {
  const h = crypto.createHash("sha256");
  h.update(fs.readFileSync(file));
  return h.digest("hex");
}

function counts(db: import("better-sqlite3").Database): Record<string, number> {
  const out: Record<string, number> = {};
  const names = db.prepare("select name from sqlite_master where type='table' and name not like 'sqlite_%'").all() as { name: string }[];
  for (const t of names) out[t.name] = (db.prepare(`select count(*) as c from ${quoteIdent(t.name)}`).get() as { c: number }).c;
  return out;
}

export async function createBackup(actor: { id: string; name: string }): Promise<BackupManifest> {
  fs.mkdirSync(BACKUP_DIR, { recursive: true, mode: 0o700 });
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;
  const file = `backup-${stamp}-${crypto.randomBytes(3).toString("hex")}.db`;
  const dest = path.join(BACKUP_DIR, file);
  if (fs.existsSync(dest)) throw new Error("A backup with that name already exists.");

  const src = new Database(DB_PATH, { readonly: true, fileMustExist: true });
  try {
    await src.backup(dest);
    fs.chmodSync(dest, 0o600);
    const copy = new Database(dest, { readonly: true, fileMustExist: true });
    let integrity: string;
    let backupCounts: Record<string, number>;
    try {
      integrity = String(copy.pragma("integrity_check", { simple: true }));
      backupCounts = counts(copy);
    } finally {
      copy.close();
    }
    const liveCounts = counts(src);
    const match = JSON.stringify(Object.entries(backupCounts).sort()) === JSON.stringify(Object.entries(liveCounts).sort());
    const manifest: BackupManifest = {
      file,
      createdAt: d.toISOString(),
      createdBy: actor.name,
      createdById: actor.id,
      sizeBytes: fs.statSync(dest).size,
      sha256: sha256(dest),
      tables: Object.keys(backupCounts).length,
      rows: Object.values(backupCounts).reduce((a, b) => a + b, 0),
      integrity,
      countsMatchedLive: match
    };
    if (integrity !== "ok") {
      throw new Error("The backup was written but failed SQLite's integrity check, so it has been kept and flagged. Do not rely on it.");
    }
    fs.writeFileSync(`${dest}.json`, JSON.stringify(manifest, null, 2), { flag: "wx", mode: 0o600 });
    return manifest;
  } finally {
    src.close();
  }
}

export type BackupRow = BackupManifest | { file: string; orphan: true; sizeBytes: number };

export function listBackups(): BackupRow[] {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  const files = fs.readdirSync(BACKUP_DIR).filter((f) => BACKUP_NAME.test(f));
  const rows: BackupRow[] = files.map((f) => {
    try {
      return JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, `${f}.json`), "utf8")) as BackupManifest;
    } catch {
      return { file: f, orphan: true as const, sizeBytes: fs.statSync(path.join(BACKUP_DIR, f)).size };
    }
  });
  return rows.sort((a, b) => ("createdAt" in b ? b.createdAt : "").localeCompare("createdAt" in a ? a.createdAt : ""));
}

/** Re-check a stored backup: hash against the manifest, then SQLite's own integrity check. */
export function verifyBackup(file: string): { ok: boolean; detail: string } {
  if (!BACKUP_NAME.test(file)) return { ok: false, detail: "Not a backup file name." };
  const full = path.join(BACKUP_DIR, file);
  if (!fs.existsSync(full)) return { ok: false, detail: "File not found." };
  let manifest: BackupManifest | null = null;
  try {
    manifest = JSON.parse(fs.readFileSync(`${full}.json`, "utf8"));
  } catch {
    /* orphan */
  }
  if (manifest && sha256(full) !== manifest.sha256) return { ok: false, detail: "The file no longer matches the checksum recorded when it was made." };
  const db = new Database(full, { readonly: true, fileMustExist: true });
  try {
    const r = String(db.pragma("integrity_check", { simple: true }));
    return r === "ok" ? { ok: true, detail: manifest ? "Checksum matches and SQLite integrity check passed." : "SQLite integrity check passed (no manifest, so no checksum to compare)." } : { ok: false, detail: `Integrity check failed: ${r}` };
  } finally {
    db.close();
  }
}

export function backupPath(file: string): string | null {
  if (!BACKUP_NAME.test(file)) return null;
  const full = path.join(BACKUP_DIR, file);
  return fs.existsSync(full) ? full : null;
}
