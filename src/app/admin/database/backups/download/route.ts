import fs from "fs";
import { NextResponse } from "next/server";
import { authorise } from "@/lib/admin/database/api-auth";
import { backupPath } from "@/lib/admin/database/backups";
import { recordAudit } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const auth = await authorise("database.backup");
  if (!auth.ok) return auth.response;
  const file = new URL(req.url).searchParams.get("file") ?? "";
  const full = backupPath(file); // strict name pattern: no path can be smuggled in
  if (!full) return NextResponse.json({ error: "Backup not found." }, { status: 404 });
  await recordAudit({ actorId: auth.actor.id, actorName: auth.actor.name, action: "database.backup.download", resource: "backup", resourceId: file });
  return new NextResponse(fs.readFileSync(full), {
    headers: { "Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "no-store" }
  });
}
