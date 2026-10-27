"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { adminBreadcrumbs, ADMIN_NAV, liveAdminHref } from "@/lib/admin/nav";
import type { AdminRoleKey } from "@/lib/admin/permissions";
import { can } from "@/lib/admin/permissions";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { AdminIcon } from "./AdminIcon";
import { AdminSearch } from "./AdminCommandPalette";

/**
 * The admin bar: search, notifications, the account menu — and, beneath it, the
 * breadcrumb trail.
 *
 * Breadcrumbs are derived from the same navigation tree the sidebar renders, so
 * the two cannot disagree — a page cannot claim to be somewhere the navigation
 * does not know about.
 */
export function AdminTopbar({
  roles,
  onOpenNav,
  navButtonRef,
  notificationCount,
  adminName,
  adminAvatar,
  onSignOut
}: {
  roles: readonly AdminRoleKey[];
  onOpenNav: () => void;
  navButtonRef?: React.Ref<HTMLButtonElement>;
  notificationCount: number;
  adminName: string;
  adminAvatar?: string | null;
  onSignOut: () => void | Promise<void>;
}) {
  const pathname = usePathname();
  const crumbs = adminBreadcrumbs(ADMIN_NAV, pathname);
  const current = liveAdminHref(ADMIN_NAV, pathname);
  const canSeeAudit = can(roles, "audit.view");

  // The profile page reads "Admin › Your access › Profile".
  const trail =
    current === "/admin/profile"
      ? [{ label: "Admin", href: "/admin" }, { label: "Your access" }, { label: "Profile" }]
      : crumbs;

  return (
    <header className="admin-topbar">
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          ref={navButtonRef}
          type="button"
          onClick={onOpenNav}
          aria-controls="admin-nav"
          aria-label="Open navigation"
          className="-ml-1 grid h-11 w-11 flex-none place-items-center rounded-full bg-white text-ink shadow-sm ring-1 ring-ink/10 transition-colors hover:text-brand xl:hidden"
        >
          <svg width="18" height="13" viewBox="0 0 15 11" aria-hidden="true">
            <path d="M0 1h15M0 5.500h15M0 10h15" stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <AdminSearch roles={roles} />
        </div>

        <div className="flex flex-none items-center gap-2 sm:gap-3">
          {canSeeAudit && (
            <Link
              href="/admin/audit"
              className={clsx(
                "relative grid h-11 w-11 place-items-center rounded-full transition-colors duration-200",
                current === "/admin/audit" ? "bg-brand/10 text-brand" : "text-ink hover:bg-white hover:text-brand"
              )}
              aria-label={notificationCount > 0 ? `Audit log, ${notificationCount} recent entries` : "Audit log"}
            >
              <AdminIcon name="bell" className="h-[1.45rem] w-[1.45rem]" />
              {notificationCount > 0 && (
                <span className="absolute right-0 top-0 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-brand px-1 text-xs font-bold leading-none text-white ring-2 ring-[#fbf1ee]">
                  {notificationCount > 9 ? "9+" : notificationCount}
                </span>
              )}
            </Link>
          )}
          <AccountDropdown name={adminName} avatar={adminAvatar} onSignOut={onSignOut} />
        </div>
      </div>

      <nav aria-label="Breadcrumb" className="mt-5">
        <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[0.95rem] text-ink/70">
          <li className="flex items-center">
            <Link href="/admin" aria-label="Admin home" className="grid h-11 w-11 place-items-center text-ink transition-colors hover:text-brand">
              <svg viewBox="0 0 24 24" className="h-[1.2rem] w-[1.2rem]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                <path d="M3.500 11 12 3.800 20.500 11" />
                <path d="M5.500 9.500V20h4.500v-5.500h4V20h4.500V9.500" />
              </svg>
            </Link>
            <span aria-hidden="true" className="ml-3 h-5 w-px bg-ink/20" />
          </li>
          {trail.map((c, i) => {
            const last = i === trail.length - 1;
            return (
              <li key={`${c.label}-${i}`} className="flex min-w-0 items-center gap-2">
                {i > 0 && <AdminIcon name="chevronRight" className="h-3 w-3 text-ink/40" />}
                {last || !c.href ? (
                  <span aria-current={last ? "page" : undefined} className={clsx("truncate", last ? "font-semibold text-brand" : "")}>
                    {c.label}
                  </span>
                ) : (
                  <Link href={c.href} className="hit-link truncate transition-colors hover:text-brand">
                    {c.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </header>
  );
}

/** Avatar + chevron, opening the few things an administrator reaches for. */
function AccountDropdown({
  name,
  avatar,
  onSignOut
}: {
  name: string;
  avatar?: string | null;
  onSignOut: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[0.9rem] text-ink/85 transition-colors hover:bg-brand/10 hover:text-brand";

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex items-center gap-2 rounded-full p-0.5 pr-1 transition-colors hover:bg-white"
      >
        <UserAvatar
          name={name}
          src={avatar}
          initialsOf={2}
          className="h-11 w-11 border-2 border-white shadow-sm"
          initialsClassName="text-sm font-semibold"
        />
        <AdminIcon name="chevronDown" className={clsx("hidden h-3.5 w-3.5 text-ink/70 transition-transform sm:block", open && "rotate-180")} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-60 rounded-2xl bg-white p-2 shadow-[0_28px_60px_-24px_rgb(60_20_20/0.45)] ring-1 ring-ink/10">
          <p className="truncate px-3 pb-2 pt-1.5 text-[0.8rem] font-semibold text-ink">{name}</p>
          <Link role="menuitem" href="/admin/profile" onClick={() => setOpen(false)} className={item}>
            <AdminIcon name="shield" className="h-4 w-4 text-brand" /> Your access
          </Link>
          <Link role="menuitem" href="/account/settings" onClick={() => setOpen(false)} className={item}>
            <AdminIcon name="gear" className="h-4 w-4 text-brand" /> Account settings
          </Link>
          <a role="menuitem" href="/" className={item}>
            <AdminIcon name="external" className="h-4 w-4 text-brand" /> View site
          </a>
          <div className="my-1 h-px bg-ink/10" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void onSignOut();
            }}
            className={item}
          >
            <AdminIcon name="logout" className="h-4 w-4 text-brand" /> Sign out
          </button>
        </div>
      )}
    </div>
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
    <div className="flex flex-wrap items-start justify-between gap-4">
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
