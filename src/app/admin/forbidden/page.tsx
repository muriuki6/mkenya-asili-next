import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin, ALL_ROLES } from "@/lib/admin/actor";
import { Chip } from "@/components/ui/SectionHeader";
import { LinkButton } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Admin · Not permitted" };

/**
 * The refusal screen.
 *
 * `requirePermission` redirects here, so this page is reached by an
 * administrator who followed a real link and was stopped. That makes it a
 * different thing from a 404, and it is built as a different thing: it has to
 * answer "why did that not open, and what now".
 *
 * What it deliberately does not do is confirm that the thing they tried to reach
 * exists. A refusal that says "no such order" to someone without `orders.view`
 * is a way to enumerate orders. So the only resource named is the permission
 * itself, which comes from our own registry and reveals nothing.
 *
 * The message is passed as a query parameter, which means it is attacker-
 * influenceable free text arriving at a page that renders it. It is rendered as
 * a plain text node below, never as markup, and the one thing interpolated into
 * the URL builder is `URLSearchParams`, which percent-encodes.
 */
export default async function AdminForbiddenPage({
  searchParams
}: {
  searchParams: { error?: string; permission?: string };
}) {
  // An administrator, so we can name what they do hold. A non-administrator
  // never gets here — `requireAdmin` in the layout has already sent them away —
  // but the check is not repeated for its own sake: this page reads the actor's
  // own access in order to explain it, so it needs the actor to exist.
  const actor = await requireAdmin("/admin");

  const missing = searchParams.permission?.split(",").filter(Boolean) ?? [];
  // Only ever echo a permission that could plausibly be one of ours: dotted,
  // short, no whitespace. An unrecognised string is dropped rather than
  // reflected, so this page cannot be turned into a generic "echo arbitrary
  // text" surface.
  const known = missing.filter((p) => /^[a-z]+\.[a-z]+$/.test(p));

  return (
    <div>
      <div className="border-b border-ink/15 pb-6">
        <h1 className="text-title-sm text-ink">Not permitted</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          You are signed in as an administrator, but this screen is not part of your access.
        </p>
      </div>

      {searchParams.error && (
        <div className="mt-8 border-l-2 border-brand-deep/40 bg-brand-deep/5 px-4 py-3">
          <p className="font-mono text-label uppercase tracking-wider text-brand-deep">
            Refused
          </p>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink">{searchParams.error}</p>
        </div>
      )}

      {known.length > 0 && (
        <div className="mt-8">
          <h2 className="text-title-xs text-ink">Missing</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {known.map((p) => (
              <li key={p}>
                <Chip tone="ink">{p}</Chip>
              </li>
            ))}
          </ul>
        </div>
      )}

      <section className="mt-12 border-t border-ink/15 pt-8">
        <h2 className="text-title-xs text-ink">What you do hold</h2>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Your access is the union of the roles assigned to your account. To change it, a super
          admin assigns or revokes a role — it is never something you can do for yourself.
        </p>

        <ul className="mt-6 border-t border-ink/15">
          {ALL_ROLES.filter((r) => actor.roles.includes(r.key)).map((r) => (
            <li key={r.key} className="border-b border-ink/12 py-4">
              <p className="text-[0.9375rem] text-ink">{r.label}</p>
              <p className="mt-0.5 text-[0.8125rem] text-stone">{r.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-ink/15 pt-8">
        <LinkButton href="/admin" variant="outline" size="sm">
          Back to the dashboard
        </LinkButton>
        <Link
          href="/admin/roles"
          className="font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
        >
          Roles &amp; access
        </Link>
      </div>

      <p className="mt-10 text-meta leading-relaxed text-stone">
        This refusal is recorded in the{" "}
        <Link href="/admin/audit" className="text-brand underline underline-offset-4">
          audit log
        </Link>
        , like every other denied attempt.
      </p>
    </div>
  );
}
