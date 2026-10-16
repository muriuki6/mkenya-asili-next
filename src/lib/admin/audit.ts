import "server-only";

import { headers } from "next/headers";
import { db } from "@/db/client";
import { adminAuditLog } from "@/db/schema";
import type { AdminRoleKey, Permission } from "./permissions";
import { can } from "./permissions";

/**
 * Writing to the audit log.
 *
 * Every consequential administrative action goes through `recordAudit`. Two
 * properties matter more than the feature itself:
 *
 * 1. It never throws. A failure to write an audit row must not roll back or
 *    block the administrator's actual work — the action already succeeded, and
 *    refusing to show the page afterwards would be a worse outcome than a gap
 *    in the trail. Failures are reported to the server log instead.
 *
 * 2. It redacts before it writes. Passwords, tokens, secrets and hashes are
 *    stripped from any payload passed in `oldValue`/`newValue`, at any depth,
 *    so an administrator cannot accidentally archive a credential by editing a
 *    record that happens to contain one. The whole value of an audit trail
 *    depends on it being safe to keep forever and safe to read.
 */

/** Keys whose values are replaced before anything is written. */
const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "password_hash",
  "newpassword",
  "currentpassword",
  "token",
  "tokenhash",
  "token_hash",
  "secret",
  "sessiontoken",
  "apikey",
  "api_key",
  "authorization",
  "cookie",
  "tokenhashes"
]);

const REDACTION = "[redacted]";

/** Depth ceiling, so a deeply nested or cyclic payload cannot stall the request. */
const MAX_DEPTH = 6;

function redact(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return "[truncated]";
  if (value === null || typeof value !== "object") return value;

  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));

  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[k] = REDACTED_KEYS.has(k.toLowerCase()) ? REDACTION : redact(v, depth + 1);
  }
  return out;
}

/**
 * The request's address, as far as the platform is behind a proxy.
 *
 * `x-forwarded-for` is a list, left-most entry being the original client. It is
 * attacker-controlled in a direct-to-internet deployment, which is acceptable
 * here because the field is investigative context for a human reading the log,
 * not an input to an authorization decision — those never consult it.
 */
function requestContext(): { ip: string | null; userAgent: string | null } {
  try {
    const h = headers();
    const fwd = h.get("x-forwarded-for");
    return {
      ip: fwd ? fwd.split(",")[0]!.trim().slice(0, 64) : (h.get("x-real-ip") ?? null)?.slice(0, 64) ?? null,
      userAgent: h.get("user-agent")?.slice(0, 255) ?? null
    };
  } catch {
    // Called outside a request scope (a script, a test). The columns are
    // nullable for exactly this reason.
    return { ip: null, userAgent: null };
  }
}

export type AuditEntry = {
  actorId: string | null;
  actorName: string;
  action: string;
  resource?: string;
  resourceId?: string;
  oldValue?: unknown;
  newValue?: unknown;
};

/**
 * Append one entry.
 *
 * `action` is a dotted verb (`resource.action`) so an entry can be filtered by
 * either half. It is not validated against the permission registry: the log
 * records what happened, and not every action an administrator performs is a
 * permission-gated one (signing in is not).
 */
export async function recordAudit(entry: AuditEntry): Promise<void> {
  try {
    const { ip, userAgent } = requestContext();
    const serialise = (v: unknown) =>
      v === undefined ? null : JSON.stringify(redact(v))?.slice(0, 8000) ?? null;

    await db.insert(adminAuditLog).values({
      actorId: entry.actorId,
      actorName: entry.actorName,
      action: entry.action,
      resource: entry.resource ?? null,
      resourceId: entry.resourceId ?? null,
      oldValue: serialise(entry.oldValue),
      newValue: serialise(entry.newValue),
      ip,
      userAgent
    });
  } catch (err) {
    console.error("[audit] failed to record entry", entry.action, err);
  }
}

/**
 * A change, captured with the record as it was and as it has become.
 *
 * Taking the "before" from the caller rather than re-reading the row inside the
 * writer is deliberate: the caller is the code that performed the update, so it
 * can hand over exactly what it changed, and the log cannot disagree with the
 * write it describes.
 */
export async function recordChange(args: {
  actor: { id: string; name: string };
  resource: string;
  resourceId: string;
  /**
   * The verb half of the dotted action, defaulting to `update`.
   *
   * Free text rather than a union of create/update/delete, because the composed
   * action is `resource.verb` and not every write is a lifecycle transition on
   * the resource itself: setting an entry's cover is `content.cover.set`, and
   * reading the log should say so rather than flatten four different media
   * writes into one indistinguishable "update". The caller supplies the verb
   * half; the resource half is always this function's.
   */
  action?: string;
  before?: unknown;
  after?: unknown;
}): Promise<void> {
  const verb = args.action ?? "update";
  await recordAudit({
    actorId: args.actor.id,
    actorName: args.actor.name,
    action: `${args.resource}.${verb}`,
    resource: args.resource,
    resourceId: args.resourceId,
    oldValue: args.before,
    newValue: args.after
  });
}

export type { AdminRoleKey, Permission };
export { can };
