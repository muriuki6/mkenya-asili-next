import { NextResponse } from "next/server";
import { authorise } from "@/lib/admin/database/api-auth";
import { browseTable, objectNames, schemaSql } from "@/lib/admin/database/introspect";
import { toCsv } from "@/lib/admin/database/csv";
import { recordAudit } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const CAP = 10_000;

/** GET ?schema=1 → CREATE statements only; GET ?table=… → that table's rows as CSV (masked columns stay masked). */
export async function GET(req: Request) {
  const auth = await authorise("database.view");
  if (!auth.ok) return auth.response;
  const url = new URL(req.url);

  if (url.searchParams.get("schema")) {
    await recordAudit({ actorId: auth.actor.id, actorName: auth.actor.name, action: "database.export.schema", resource: "database" });
    return new NextResponse(schemaSql(), {
      headers: { "Content-Type": "application/sql; charset=utf-8", "Content-Disposition": 'attachment; filename="mkenya-asili-schema.sql"', "Cache-Control": "no-store" }
    });
  }

  const table = url.searchParams.get("table") ?? "";
  if (!objectNames().has(table)) return NextResponse.json({ error: "Unknown table." }, { status: 404 });
  const dir = url.searchParams.get("dir") === "desc" ? "desc" : "asc";
  const res = browseTable({ table, page: 1, pageSize: CAP, q: url.searchParams.get("q") ?? undefined, sort: url.searchParams.get("sort") ?? undefined, dir });
  if (res.withheld) return NextResponse.json({ error: "This table's rows are not exportable." }, { status: 403 });
  await recordAudit({
    actorId: auth.actor.id,
    actorName: auth.actor.name,
    action: "database.export.table",
    resource: table,
    newValue: { rows: res.rows.length, total: res.total, capped: res.total > CAP }
  });
  return new NextResponse(toCsv(res.columns, res.rows.map((r) => r.raw)), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${table}.csv"`, "Cache-Control": "no-store" }
  });
}
