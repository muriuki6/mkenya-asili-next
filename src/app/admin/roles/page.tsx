import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/actor";
import { getRoleAssignmentCounts, getAdminsWithRole } from "@/lib/admin/actor";
import { ROLE_LABELS, ROLE_DESCRIPTIONS, permissionsForRole } from "@/lib/admin/permissions";
import type { AdminRoleKey } from "@/lib/admin/permissions";
import { Chip } from "@/components/ui/SectionHeader";

export const metadata: Metadata = { title: "Admin · Roles" };

const ROLE_KEYS = Object.keys(ROLE_LABELS) as AdminRoleKey[];

/**
 * What each role is for and who holds it.
 *
 * Read-only by design. The authority table in `permissions.ts` is the source of
 * truth and is not editable from the interface: a role that can be edited is a
 * role whose meaning has drifted from its name, and the name is what every
 * permission check and every audit entry relies on.
 */
export default async function AdminRolesPage() {
  await requirePermission("roles.view", "/admin/roles");

  const counts = await getRoleAssignmentCounts();
  const holders = await Promise.all(ROLE_KEYS.map((key) => getAdminsWithRole(key)));

  return (
    <div>
      <div className="border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">Roles</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Roles are additive: an administrator holding two roles gets the union of what each permits,
          never the intersection. Every role below is granted on a person&apos;s{" "}
          <Link href="/admin/admins" className="text-moss underline underline-offset-4">
            staff page
          </Link>
          .
        </p>
      </div>

      <ul className="mt-10 border-t border-ink/15">
        {ROLE_KEYS.map((key, i) => {
          const permissions = permissionsForRole(key);
          const withRole = holders[i];
          return (
            <li key={key} className="border-b border-ink/15 py-8">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <h2 className="text-[1.0625rem] text-ink">{ROLE_LABELS[key]}</h2>
                <span className="font-mono text-label uppercase tracking-wider text-stone-faint">
                  {counts.get(key) ?? 0} holder{(counts.get(key) ?? 0) === 1 ? "" : "s"}
                </span>
              </div>

              <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                {ROLE_DESCRIPTIONS[key]}
              </p>

              <p className="mt-4 font-mono text-label uppercase tracking-wider text-stone-faint">
                {key === "SUPER_ADMIN"
                  ? `Unrestricted — all ${permissions.length} permissions`
                  : `${permissions.length} permission${permissions.length === 1 ? "" : "s"}`}
              </p>
              {key !== "SUPER_ADMIN" ? (
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {permissions.map((p) => (
                    <li
                      key={p}
                      className="rounded-[2px] border border-ink/15 px-2 py-0.5 font-mono text-[0.6875rem] tracking-wide text-stone"
                    >
                      {p}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-5">
                {withRole.length === 0 ? (
                  <p className="text-[0.8125rem] text-stone-faint">Nobody holds this role.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {withRole.map((h) => (
                      <li key={h.id}>
                        <Link
                          href={`/admin/admins/${h.id}`}
                          className="inline-block"
                        >
                          <Chip tone="neutral">{h.name}</Chip>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
