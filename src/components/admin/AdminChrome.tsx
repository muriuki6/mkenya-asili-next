"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { adminBreadcrumbs, ADMIN_NAV, liveAdminHref } from "@/lib/admin/nav";
import type { AdminRoleKey } from "@/lib/admin/permissions";
import { can } from "@/lib/admin/permissions";

/**
 * The admin bar: breadcrumbs, the way back to the site, and the mobile toggle.
 *
 * Breadcrumbs are derived from the same navigation tree the sidebar renders, so
 * the two cannot disagree — a page cannot claim to be somewhere the navigation
 * does not know about.
 */
export function AdminTopbar({
  roles,
  onOpenNav,
  notificationCount
}: {
  roles: readonly AdminRoleKey[];
  onOpenNav: () => void;
  notificationCount: number;
}) {
  const pathname = usePathname();
  const crumbs = adminBreadcrumbs(ADMIN_NAV, pathname);
  const current = liveAdminHref(ADMIN_NAV, pathname);
  const canSeeAudit = can(roles, "audit.view");

  return (
    <header className="sticky top-0 z-30 border-b border-ink/12 bg-bone/90 backdrop-blur-md supports-[backdrop-filter]:bg-bone/75">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onOpenNav}
          aria-controls="admin-nav"
          aria-label="Open navigation"
          className="-ml-2 grid h-9 w-9 flex-none place-items-center rounded-[3px] text-stone transition-colors hover:bg-ink/5 hover:text-ink xl:hidden"
        >
          <svg width="16" height="12" viewBox="0 0 15 11" aria-hidden="true">
            <path d="M0 1h15M0 5.5h15M0 10h15" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
          <ol className="flex min-w-0 items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-stone">
            {crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return (
                <li key={`${c.label}-${i}`} className="flex min-w-0 items-center gap-1.5">
                  {i > 0 && (
                    <span aria-hidden="true" className="text-ink/20">
                      /
                    </span>
                  )}
                  {last || !c.href ? (
                    <span aria-current={last ? "page" : undefined} className="truncate text-ink">
                      {c.label}
                    </span>
                  ) : (
                    <Link href={c.href} className="truncate transition-colors hover:text-ink">
                      {c.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="flex flex-none items-center gap-1">
          {/* The audit log is the console's own notification channel for now:
              anything that happened since you last looked. Counting the entries
              newer than the visit is honest about what it is, and it disappears
              once a real notification system lands rather than pretending. */}
          {canSeeAudit && (
            <Link
              href="/admin/audit"
              className={clsx(
                "relative grid h-9 w-9 place-items-center rounded-[3px] transition-colors duration-200",
                current === "/admin/audit" ? "bg-ink/[0.06] text-ink" : "text-stone hover:bg-ink/5 hover:text-ink"
              )}
              aria-label={notificationCount > 0 ? `Audit log, ${notificationCount} recent entries` : "Audit log"}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                <path d="M5 4h14v16l-2.5-1.6L14 20l-2-1.6L10 20l-2.5-1.6L5 20V4Z" />
                <path d="M9 9h6M9 12.5h6" />
              </svg>
              {notificationCount > 0 && (
                <span
                  className="absolute -right-0.5 -top-0.5 grid h-[15px] min-w-[15px] place-items-center rounded-full bg-brand px-1 font-mono text-[0.5rem] font-medium leading-none text-ink"
                >
                  {notificationCount > 9 ? "9+" : notificationCount}
                </span>
              )}
            </Link>
          )}

          <a
            href="/"
            className="ml-1 hidden min-h-[36px] items-center gap-2 rounded-[3px] border border-ink/15 px-3 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-stone transition-colors duration-200 hover:border-ink hover:text-ink sm:inline-flex"
          >
            View site
            <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
              <path d="M1 8L8 1M3 1h5v5" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </a>
        </div>
      </div>
    </header>
  );
}

/**
 * The heading block every admin page opens with.
 *
 * One component, because the alternative is eight hand-built page headers that
 * drift apart, and because the title, the breadcrumb and the primary action
 * belong in a fixed relationship.
 */
export function AdminPageHeader({
  title,
  description,
  actions
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/15 pb-5">
      <div className="min-w-0">
        <h1 className="font-display text-[1.6rem] leading-tight text-ink">{title}</h1>
        {description && (
          <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-none flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

/** A permission refusal. Explains itself, and offers the way back. */
export function ForbiddenNotice({ permission, detail }: { permission?: string; detail?: string }) {
  return (
    <div className="max-w-prose">
      <p className="font-mono text-label uppercase tracking-wider text-danger">Not permitted</p>
      <h1 className="mt-3 font-display text-[1.6rem] leading-tight text-ink">
        This section is outside your access
      </h1>
      <p className="mt-3 text-[0.9375rem] leading-relaxed text-stone">
        {detail ??
          "Your account does not hold the permission this area requires. Nothing was changed and nothing was revealed."}
        {permission && (
          <>
            {" "}
            The permission required is{" "}
            <code className="font-mono text-[0.8125rem] text-ink">{permission}</code>.
          </>
        )}
      </p>
      <p className="mt-4 text-[0.9375rem] leading-relaxed text-stone">
        If you believe this is wrong, a super admin can assign the role from Roles &amp; access.
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-4">
        <Link
          href="/admin"
          className="inline-flex min-h-[42px] items-center rounded-[3px] bg-brand px-5 text-[0.875rem] font-medium text-bone transition-colors hover:bg-brand-deep"
        >
          Back to the dashboard
        </Link>
        <Link href="/admin/profile" className="text-[0.875rem] text-stone underline underline-offset-4 hover:text-ink">
          See what I can access
        </Link>
      </div>
    </div>
  );
}
