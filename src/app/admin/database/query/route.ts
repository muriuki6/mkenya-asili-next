import { NextResponse } from "next/server";
import { authorise, sameOrigin, rateLimited } from "@/lib/admin/database/api-auth";
import { runReadOnlyQuery } from "@/lib/admin/database/run-query";
import { recordAudit } from "@/lib/admin/audit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Runs one read-only query on the server. Never accepts a connection string, a path or a database name. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  const auth = await authorise("database.view");
  if (!auth.ok) return auth.response;
  if (!req.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ error: "Expected JSON." }, { status: 415 });
  }
  if (rateLimited(`q:${auth.actor.id}`, 30)) {
    return NextResponse.json({ error: "Too many queries — wait a moment and try again." }, { status: 429 });
  }

  let body: { sql?: unknown; limit?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const sql = typeof body.sql === "string" ? body.sql : "";
  const limit = Number(body.limit) || 500;

  const out = await runReadOnlyQuery(sql, limit, req.signal);

  // Only the statement text (truncated) and the outcome are recorded — never result data.
  await recordAudit({
    actorId: auth.actor.id,
    actorName: auth.actor.name,
    action: out.ok ? "database.query.run" : `database.query.${out.kind}`,
    resource: "database",
    newValue: {
      sql: sql.slice(0, 1500),
      ok: out.ok,
      rows: out.ok ? out.rows.length : undefined,
      truncated: out.ok ? out.truncated : undefined,
      ms: out.durationMs,
      error: out.ok ? undefined : out.message.slice(0, 300)
    }
  });

  return NextResponse.json(out, { status: 200, headers: { "Cache-Control": "no-store" } });
}
