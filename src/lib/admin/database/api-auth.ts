import "server-only";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAdminRoles } from "@/lib/admin/actor";
import { can, type Permission } from "@/lib/admin/permissions";
import { recordAudit } from "@/lib/admin/audit";

export type ApiActor = { id: string; name: string };

/**
 * Authorisation for the database route handlers.
 *
 * Route handlers cannot redirect to a login page the way pages do, so this
 * answers with 401 / 403 JSON. It re-checks the administrator gate and the
 * role assignment on every request — the same two checks `requireAdmin` makes —
 * and the refusal is recorded, so a denied attempt on the database area leaves
 * a trace. Hiding the nav link is never the control.
 */
export async function authorise(
  permission: Permission
): Promise<{ ok: true; actor: ApiActor } | { ok: false; response: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, response: NextResponse.json({ error: "Sign in to continue." }, { status: 401 }) };
  if (user.role !== "ADMIN") return { ok: false, response: NextResponse.json({ error: "Not permitted." }, { status: 403 }) };
  const roles = await getAdminRoles(user.id);
  if (!roles.length || !can(roles, permission)) {
    await recordAudit({
      actorId: user.id,
      actorName: user.name,
      action: "database.access.denied",
      resource: "database",
      newValue: { permission }
    });
    return { ok: false, response: NextResponse.json({ error: "Not permitted." }, { status: 403 }) };
  }
  return { ok: true, actor: { id: user.id, name: user.name } };
}

/**
 * CSRF guard for state-changing or query requests: the browser always sends an
 * Origin on a cross-site POST, and it must name this host. (The session cookie
 * is also SameSite=Lax, which already withholds it from cross-site POSTs.)
 */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const hits = new Map<string, number[]>();
/** A small in-process limiter: `max` calls per minute per administrator. */
export function rateLimited(key: string, max = 30): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}
