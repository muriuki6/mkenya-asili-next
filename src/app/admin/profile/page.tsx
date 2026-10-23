import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission, ALL_ROLES } from "@/lib/admin/actor";
import { getActorActivity } from "@/lib/queries/admin";
import { ROLE_LABELS, PERMISSIONS, ROLE_DESCRIPTIONS } from "@/lib/admin/permissions";
import type { Permission } from "@/lib/admin/permissions";
import { AdminIcon, type AdminIconName } from "@/components/admin/AdminIcon";
import { UserAvatar } from "@/components/ui/UserAvatar";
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
      ? { label: "Disabled", bad: true }
      : actor.user.status === "SUSPENDED"
        ? { label: "Suspended", bad: true }
        : actor.user.status === "DEACTIVATED"
          ? { label: "Deactivated", bad: true }
          : { label: "Active", bad: false };

  const heading = (icon: AdminIconName, title: string, text?: React.ReactNode, right?: React.ReactNode, h1 = false) => {
    const T = h1 ? "h1" : "h2";
    return (
      <div className="flex items-start gap-4 sm:gap-5">
        <span className="admin-icon-disc"><AdminIcon name={icon} className="h-[1.45rem] w-[1.45rem]" /></span>
        <div className="min-w-0 flex-1">
          <T className="font-sans text-[1.35rem] font-bold leading-tight tracking-tight text-ink">{title}</T>
          {text && <div className="mt-2 max-w-[44rem] text-[1rem] leading-[1.65] text-ink/65">{text}</div>}
        </div>
        {right}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* ── Banner ───────────────────────────────────────────────── */}
      <section className="profile-banner" aria-label="Your profile">
        <svg aria-hidden="true" viewBox="0 0 1200 220" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <path d="M520 220C640 120 760 150 860 90S1060 10 1200 40V0H760C700 60 600 120 520 220Z" fill="#fff" opacity="0.05" />
          <path d="M700 220C820 140 940 170 1040 110S1150 60 1200 80V220Z" fill="#fff" opacity="0.06" />
        </svg>
        <div className="relative flex flex-wrap items-center gap-x-7 gap-y-5 p-6 sm:p-8">
          <UserAvatar
            name={actor.user.name}
            src={actor.user.avatarSrc}
            initialsOf={2}
            label={`Photo of ${actor.user.name}`}
            className="h-24 w-24 border-4 border-[#c4303b] shadow-[0_0_0_3px_rgb(255_255_255/0.14),0_18px_30px_-12px_rgb(0_0_0/0.6)] sm:h-32 sm:w-32"
            initialsClassName="font-display text-3xl"
          />
          <div className="min-w-[12rem] flex-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#a8242f]/80 px-3.5 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.08em] ring-1 ring-white/15">
              <AdminIcon name="crown" className="h-3.5 w-3.5" />
              {actor.roles.includes("SUPER_ADMIN") ? "Super admin" : `${heldRoles.length} role${heldRoles.length === 1 ? "" : "s"}`}
            </span>
            <p className="mt-3 break-words text-[1.75rem] font-bold leading-tight tracking-tight sm:text-[2.25rem]">{actor.user.name}</p>
            <p className="mt-1 break-all text-[1rem] text-white/75">{actor.user.email}</p>
          </div>
          <Link
            href="/account/settings"
            className="inline-flex items-center gap-3 rounded-2xl bg-white/[0.08] px-6 py-3.5 text-[0.95rem] font-medium text-white ring-1 ring-white/25 backdrop-blur transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <AdminIcon name="camera" className="h-5 w-5" />
            {actor.user.avatarSrc ? "Change photo" : "Add a photo"}
          </Link>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-6">
          <section className="admin-panel">
            {heading(
              "person",
              "Your access",
              "The account you are signed in as, the roles assigned to it, and everything those roles permit. Authority comes from a role assignment — never from the account type itself — so everything here was granted by another administrator and can be taken back the same way.",
              undefined,
              true
            )}
          </section>

          {/* ── Identity ─────────────────────────────────────────── */}
          <section className="admin-panel">
            <div className="flex items-center gap-3">
              <span className="admin-icon-disc sm"><AdminIcon name="person" className="h-5 w-5" /></span>
              <h2 className="font-sans text-[1.25rem] font-bold tracking-tight text-ink">Account</h2>
            </div>
            <dl className="mt-6 grid divide-y divide-ink/10 sm:grid-cols-[0.85fr_1.7fr_0.8fr] sm:divide-x sm:divide-y-0">
              <div className="pb-4 sm:pb-0 sm:pr-6">
                <dt className="text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-ink/55">Name</dt>
                <dd className="mt-2.5 text-[1.05rem] font-bold text-ink">{actor.user.name}</dd>
              </div>
              <div className="py-4 sm:px-6 sm:py-0">
                <dt className="text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-ink/55">Email</dt>
                <dd className="mt-2.5 flex items-center gap-2.5 [overflow-wrap:anywhere] text-[1.05rem] text-ink">
                  <AdminIcon name="mail" className="h-5 w-5 flex-none text-brand" />
                  {actor.user.email}
                </dd>
              </div>
              <div className="pt-4 sm:pl-6 sm:pt-0">
                <dt className="text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-ink/55">State</dt>
                <dd className="mt-2">
                  <span className={accountState.bad ? "pill-active pill-bad" : "pill-active"}>{accountState.label}</span>
                </dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href={`/admin/admins/${actor.user.id}`}
                className="admin-btn !min-h-[3.2rem] !px-6 !text-[0.95rem]"
              >
                <AdminIcon name="gear" className="h-[1.05rem] w-[1.05rem]" />
                Manage this staff record
              </Link>
              <Link
                href="/account"
                className="inline-flex items-center gap-2.5 text-[0.95rem] font-semibold text-brand transition-colors hover:text-brand-deep"
              >
                <AdminIcon name="gear" className="h-4 w-4" />
                Customer account settings
                <AdminIcon name="arrowRight" className="h-4 w-4" />
              </Link>
            </div>
          </section>

          {/* ── Roles ────────────────────────────────────────────── */}
          <section className="admin-panel">
            {heading(
              "people",
              "Roles held",
              "Roles are additive. Holding two gives you the union of what each permits, never the intersection — so two narrow roles together are more powerful than either alone, never less.",
              <span className="flex-none rounded-full bg-[#fbe3e1] px-4 py-2 text-[0.85rem] font-semibold text-brand-deep">
                {heldRoles.length} {heldRoles.length === 1 ? "Role" : "Roles"}
              </span>
            )}

            <ul className="mt-6 grid gap-3 md:grid-cols-2">
              {heldRoles.map((r) => (
                <li key={r.key} className="admin-tile">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                    <h3 className="text-[1rem] font-bold text-ink">{r.label}</h3>
                    <code className="font-mono text-[0.6875rem] text-stone">{r.key}</code>
                  </div>
                  <p className="mt-1.5 max-w-prose text-[0.875rem] leading-relaxed text-ink/65">
                    {ROLE_DESCRIPTIONS[r.key]}
                  </p>
                </li>
              ))}
            </ul>

            {actor.isSuperAdmin ? (
              <p className="mt-4 text-[0.875rem] leading-relaxed text-ink/65">
                As a super admin this is unrestricted: every permission in the registry is held, and
                new ones added to it are held automatically.
              </p>
            ) : (
              <p className="mt-4 text-[0.875rem] leading-relaxed text-ink/65">
                To change what you can do, a super admin grants or revokes a role on your{" "}
                <Link href={`/admin/admins/${actor.user.id}`} className="text-brand underline underline-offset-4">
                  staff record
                </Link>
                . It is never something you can do for yourself.
              </p>
            )}
          </section>

          {/* ── Permissions ──────────────────────────────────────── */}
          <section className="admin-panel">
            {heading(
              "key",
              "Permissions",
              "Everything the console recognises, by area. Anything greyed out is refused — a link pointing at it will not open, and the attempt is recorded.",
              <span className="flex-none rounded-full bg-[#fbe3e1] px-4 py-2 text-[0.85rem] font-semibold text-brand-deep">
                {actor.permissions.length} of {PERMISSIONS.length} held
              </span>
            )}

            <div className="mt-6 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {[...byResource.entries()].map(([resource, permissions]) => {
                const mine = permissions.filter((p) => held.has(p));
                return (
                  <div key={resource} className="admin-tile flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-[0.75rem] font-bold uppercase tracking-[0.08em] text-ink">
                        {resource.replace(/_/g, " ")}
                      </h3>
                      <span className="text-[0.7rem] font-semibold tabular-nums text-ink/55">
                        {mine.length}/{permissions.length}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-700"
                        style={{ width: `${permissions.length ? (mine.length / permissions.length) * 100 : 0}%` }}
                      />
                    </div>
                    <ul className="flex flex-wrap gap-1.5">
                      {permissions.map((p) => {
                        const on = held.has(p);
                        return (
                          <li
                            key={p}
                            className={
                              on
                                ? "rounded-full border border-brand/25 bg-white px-2.5 py-0.5 font-mono text-[0.6875rem] tracking-wide text-ink"
                                : "rounded-full border border-ink/10 px-2.5 py-0.5 font-mono text-[0.6875rem] tracking-wide text-stone/70 line-through decoration-ink/20"
                            }
                          >
                            {p}
                          </li>
                        );
                      })}
                    </ul>
                    {mine.length === 0 && (
                      <p className="text-[0.7rem] font-semibold uppercase tracking-wider text-stone/70">none</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── Your own trail ───────────────────────────────────── */}
          <section className="admin-panel">
            {heading(
              "list",
              "Your recent activity",
              <>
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
              </>
            )}

            {activity.length === 0 ? (
              <p className="mt-5 text-[0.9375rem] text-stone">
                Nothing recorded yet. Your first action will appear here.
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-ink/10 !rounded-none !border-0 !bg-transparent !shadow-none">
                {activity.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
                    <code className="rounded-full bg-brand/10 px-2.5 py-0.5 font-mono text-[0.75rem] text-brand-deep">
                      {a.action}
                    </code>
                    {a.resource && (
                      <span className="text-[0.8125rem] text-stone">
                        {a.resource}
                        {a.resourceId && (
                          <span className="ml-1.5 font-mono text-[0.6875rem] text-stone">{a.resourceId}</span>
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

        {/* ── Side card ────────────────────────────────────────────── */}
        <aside className="xl:sticky xl:top-6 xl:self-start">
          <div className="admin-panel secure-card overflow-hidden !p-7">
            <span className="admin-icon-disc sm"><AdminIcon name="shield" className="h-5 w-5" /></span>
            <h2 className="mt-4 font-sans text-[1.3rem] font-bold tracking-tight text-ink">Secure Access</h2>
            <p className="mt-3 max-w-[16rem] text-[1rem] leading-[1.65] text-ink/65">
              Your role and permissions keep Mkenya Asili running smoothly and securely.
            </p>
            <svg viewBox="0 0 240 190" className="mx-auto mt-4 h-44 w-full max-w-[15rem]" role="img" aria-label="A shield with a padlock">
              <defs>
                <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#d9363f" />
                  <stop offset="1" stopColor="#9c1a25" />
                </linearGradient>
              </defs>
              {[ -50, -25, 0, 25, 50 ].map((r) => (
                <ellipse key={r} cx="120" cy="150" rx="22" ry="62" fill="#f3b9b9" opacity="0.55" transform={`rotate(${r} 120 168)`} />
              ))}
              <path d="M120 22 62 44v46c0 38 24 66 58 80 34-14 58-42 58-80V44L120 22Z" fill="url(#sg)" />
              <path d="M120 22 62 44v46c0 38 24 66 58 80V22Z" fill="#fff" opacity="0.1" />
              <rect x="94" y="84" width="52" height="40" rx="8" fill="#fff" />
              <path d="M104 84V72a16 16 0 0 1 32 0v12" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
              <circle cx="120" cy="101" r="6" fill="#a81c28" />
              <rect x="117.500" y="102" width="5" height="13" rx="2.500" fill="#a81c28" />
            </svg>
          </div>
        </aside>
      </div>
    </div>
  );
}
