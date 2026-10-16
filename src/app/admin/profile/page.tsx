import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission, ALL_ROLES } from "@/lib/admin/actor";
import { getActorActivity } from "@/lib/queries/admin";
import { ROLE_LABELS, PERMISSIONS, ROLE_DESCRIPTIONS } from "@/lib/admin/permissions";
import type { Permission } from "@/lib/admin/permissions";
import { Chip } from "@/components/ui/SectionHeader";
import { LinkButton } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Your access" };

/**
 * The administrator's own access, in one place.
 *
 * The account card at the foot of the sidebar links here, and so does the
 * refusal screen's "see what I can access" — which makes this page the answer
 * to two questions that both end in "why can't I get in": who am I signed in as,
 * and what does that let me do.
 *
 * It is deliberately gated on `profile.view`, which every role holds, and
 * deliberately *not* gated on `audit.view`. Reading the whole audit log is the
 * authority to review what other administrators did and stays with a super
 * admin; seeing the entries you yourself wrote is nobody's business but yours,
 * so that half of the trail is available to everyone and the other half is not.
 *
 * Every permission is shown, held or not. A list of only what you can do reads
 * as reassurance; the list next to it, greyed, is what actually answers the
 * question, because a missing permission is the reason a link is absent.
 */
export default async function AdminProfilePage() {
  const actor = await requirePermission("profile.view", "/admin/profile");
  const activity = await getActorActivity(actor.user.id);

  const held = new Set<Permission>(actor.permissions);
  const heldRoles = ALL_ROLES.filter((r) => actor.roles.includes(r.key));

  // Group the registry by resource so the list reads as a set of areas rather
  // than 52 loose strings. The registry is already `resource.action`, so the
  // grouping is a projection of it rather than a second table to keep in sync.
  const byResource = new Map<string, Permission[]>();
  for (const p of PERMISSIONS as readonly (readonly [string, string])[]) {
    const key = p[0];
    const full = `${key}.${p[1]}` as Permission;
    const list = byResource.get(key);
    if (list) list.push(full);
    else byResource.set(key, [full]);
  }

  const accountState =
    actor.user.disabledAt
      ? { label: "Disabled", tone: "danger" as const }
      : actor.user.status === "SUSPENDED"
        ? { label: "Suspended", tone: "danger" as const }
        : actor.user.status === "DEACTIVATED"
          ? { label: "Deactivated", tone: "danger" as const }
          : { label: "Active", tone: "brand" as const };

  return (
    <div>
      <div className="border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">Your access</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          The account you are signed in as, the roles assigned to it, and everything those roles
          permit. Authority comes from a role assignment — never from the account type itself — so
          everything here was granted by another administrator and can be taken back the same way.
        </p>
      </div>

      {/* ── Identity ─────────────────────────────────────────────── */}
      <section className="mt-10">
        <h2 className="text-title-xs text-ink">Account</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="font-mono text-label uppercase tracking-wider text-stone">Name</dt>
            <dd className="mt-1.5 text-[0.9375rem] text-ink">{actor.user.name}</dd>
          </div>
          <div>
            <dt className="font-mono text-label uppercase tracking-wider text-stone">Email</dt>
            <dd className="mt-1.5 break-words text-[0.9375rem] text-ink">{actor.user.email}</dd>
          </div>
          <div>
            <dt className="font-mono text-label uppercase tracking-wider text-stone">
              State
            </dt>
            <dd className="mt-1.5">
              <Chip tone={accountState.tone}>{accountState.label}</Chip>
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <LinkButton href={`/admin/admins/${actor.user.id}`} variant="outline" size="sm">
            Manage this staff record
          </LinkButton>
          <Link
            href="/account"
            className="font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
          >
            Customer account settings
          </Link>
        </div>
      </section>

      {/* ── Roles ────────────────────────────────────────────────── */}
      <section className="mt-14 border-t border-ink/15 pt-10">
        <h2 className="text-title-xs text-ink">Roles held</h2>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Roles are additive. Holding two gives you the union of what each permits, never the
          intersection — so two narrow roles together are more powerful than either alone, never
          less.
        </p>

        <ul className="mt-6 border-t border-ink/15">
          {heldRoles.map((r) => (
            <li key={r.key} className="border-b border-ink/12 py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h3 className="text-[0.9375rem] text-ink">{r.label}</h3>
                <code className="font-mono text-[0.6875rem] text-stone">{r.key}</code>
              </div>
              <p className="mt-1.5 max-w-prose text-[0.8125rem] leading-relaxed text-stone">
                {ROLE_DESCRIPTIONS[r.key]}
              </p>
            </li>
          ))}
        </ul>

        {actor.isSuperAdmin ? (
          <p className="mt-4 text-[0.8125rem] leading-relaxed text-stone">
            As a super admin this is unrestricted: every permission in the registry is held, and
            new ones added to it are held automatically.
          </p>
        ) : (
          <p className="mt-4 text-[0.8125rem] leading-relaxed text-stone">
            To change what you can do, a super admin grants or revokes a role on your{" "}
            <Link href={`/admin/admins/${actor.user.id}`} className="text-brand underline underline-offset-4">
              staff record
            </Link>
            . It is never something you can do for yourself.
          </p>
        )}
      </section>

      {/* ── Permissions ──────────────────────────────────────────── */}
      <section className="mt-14 border-t border-ink/15 pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 className="text-title-xs text-ink">Permissions</h2>
          <p className="font-mono text-label uppercase tracking-wider text-stone">
            {actor.permissions.length} of {PERMISSIONS.length} held
          </p>
        </div>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Everything the console recognises, by area. Anything greyed out is refused — a link
          pointing at it will not open, and the attempt is recorded.
        </p>

        <div className="mt-6 border-t border-ink/15">
          {[...byResource.entries()].map(([resource, permissions]) => {
            const mine = permissions.filter((p) => held.has(p));
            return (
              <div
                key={resource}
                className="grid gap-2 border-b border-ink/12 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6"
              >
                <h3 className="font-mono text-[0.6875rem] uppercase tracking-wider text-stone sm:pt-1">
                  {resource.replace(/_/g, " ")}
                </h3>
                <ul className="flex flex-wrap gap-1.5">
                  {permissions.map((p) => {
                    const on = held.has(p);
                    return (
                      <li
                        key={p}
                        className={
                          on
                            ? "rounded-[2px] border border-brand/30 bg-brand/5 px-2 py-0.5 font-mono text-[0.6875rem] tracking-wide text-ink"
                            : "rounded-[2px] border border-ink/10 px-2 py-0.5 font-mono text-[0.6875rem] tracking-wide text-stone/70 line-through decoration-ink/20"
                        }
                      >
                        {p}
                      </li>
                    );
                  })}
                </ul>
                {mine.length === 0 && (
                  <p className="font-mono text-[0.625rem] uppercase tracking-wider text-stone/70 sm:col-start-2">
                    none
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Your own trail ───────────────────────────────────────── */}
      <section className="mt-14 border-t border-ink/15 pt-10">
        <h2 className="text-title-xs text-ink">Your recent activity</h2>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          The entries you have written, most recent first.{" "}
          {actor.permissions.includes("audit.view") ? (
            <>
              You can also{" "}
              <Link href="/admin/audit" className="text-brand underline underline-offset-4">
                read the full log
              </Link>
              , including what other administrators have done.
            </>
          ) : (
            <>
              Reading what <em>other</em> administrators have done is a separate permission, held only
              by a super admin.
            </>
          )}
        </p>

        {activity.length === 0 ? (
          <p className="mt-5 text-[0.9375rem] text-stone">
            Nothing recorded yet. Your first action will appear here.
          </p>
        ) : (
          <ul className="mt-5 border-t border-ink/15">
            {activity.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-ink/12 py-3"
              >
                <code className="rounded-[3px] bg-ink/8 px-1.5 py-0.5 font-mono text-[0.75rem] text-ink">
                  {a.action}
                </code>
                {a.resource && (
                  <span className="text-[0.8125rem] text-stone">
                    {a.resource}
                    {a.resourceId && (
                      <span className="ml-1.5 font-mono text-[0.6875rem] text-stone">
                        {a.resourceId}
                      </span>
                    )}
                  </span>
                )}
                <span className="ml-auto font-mono text-[0.6875rem] text-stone">
                  {formatDateTime(a.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
