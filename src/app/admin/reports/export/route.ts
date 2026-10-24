import { NextResponse } from "next/server";
import { authorise } from "@/lib/admin/database/api-auth";
import { toCsv } from "@/lib/admin/database/csv";
import { recordAudit } from "@/lib/admin/audit";
import { REPORTS, buildReport, type ReportKey } from "@/lib/admin/reports";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET ?type=orders&from=YYYY-MM-DD&to=YYYY-MM-DD → CSV. Permission is per report; every export is audited. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const def = REPORTS.find((r) => r.key === url.searchParams.get("type"));
  if (!def) return NextResponse.json({ error: "Unknown report." }, { status: 404 });
  const auth = await authorise(def.permission);
  if (!auth.ok) return auth.response;

  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const table = await buildReport(def.key as ReportKey, def.ranged ? from : null, def.ranged ? to : null);
  await recordAudit({
    actorId: auth.actor.id,
    actorName: auth.actor.name,
    action: "report.export",
    resource: def.key,
    newValue: { rows: table.rows.length, from: from ?? null, to: to ?? null }
  });
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(toCsv(table.columns, table.rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mkenya-asili-${def.key}-${stamp}.csv"`,
      "Cache-Control": "no-store"
    }
  });
}
