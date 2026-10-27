"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { AdminIcon } from "./AdminIcon";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { ADMIN_NAV, isGroup, isLink, type AdminNavEntry } from "@/lib/admin/nav";
import { can, type AdminRoleKey, type Permission } from "@/lib/admin/permissions";

/**
 * The admin sidebar.
 *
 * Same information architecture as the public navigation and a different
 * surface: the public header is a band over the page, the admin is a fixed rail
 * with the account pinned to its foot. It shares the palette, the type scale
 * and the bead-thread seam so it reads as the same organisation, but the
 * density is an internal tool's density — smaller type, tighter rows, no
 * editorial whitespace.
 *
 * The rail is a client component for two reasons that a server render cannot
 * serve: the active section is the current URL, and the rail collapses behind a
 * toggle below `xl` where a fixed column would eat the table.
 *
 * Anything the current administrator cannot do is not rendered at all — not
 * greyed out, not linked. And anything not built yet is rendered as inert text
 * with its reason, so the map of the platform is legible without a single dead
 * link. Hiding a section is presentation; the gate that decides it is
 * `requireAdmin`/`requirePermission` on the server.
 */
export function AdminSidebar({
  roles,
  adminName,
  adminAvatar,
  mobileOpen,
  onCloseMobile,
  onNavigate
}: {
  roles: readonly AdminRoleKey[];
  adminName: string;
  adminAvatar?: string | null;
  mobileOpen: boolean;
  /** Dismiss the drawer and return focus to the control that opened it. */
  onCloseMobile: () => void;
  /** Close after a navigation; the destination, not the trigger, takes focus. */
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  const allowed = (permission: Permission) => can(roles, permission);
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [isWide, setIsWide] = useState(false);

  // The rail is a permanent column from `xl` and an off-canvas drawer below
  // it. The same element plays both roles, so "closed" only means hidden on
  // the smaller widths.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const sync = () => setIsWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // A shut drawer must be out of the tab order and out of the accessibility
  // tree, not merely translated off-screen.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (!mobileOpen && !isWide) panel.setAttribute("inert", "");
    else panel.removeAttribute("inert");
  }, [mobileOpen, isWide]);

  // While the drawer is open it behaves like every other modal surface:
  // the page behind it does not scroll, Escape dismisses it, and focus
  // starts on the first control inside it.
  useEffect(() => {
    if (!mobileOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobile();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Scrim, small screens only. */}
      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={clsx(
          "fixed inset-0 z-40 bg-ink/45 transition-opacity duration-300 xl:hidden",
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        )}
      />

      <aside
        id="admin-nav"
        ref={panelRef}
        className={clsx(
          "admin-rail fixed inset-y-0 left-0 z-50 flex w-[20rem] flex-col",
          "transition-transform duration-300 ease-editorial xl:sticky xl:top-0 xl:z-auto xl:h-dvh xl:translate-x-0 xl:shadow-none",
          mobileOpen ? "translate-x-0 shadow-[0_0_60px_-10px_rgb(20_18_15/0.4)]" : "-translate-x-full"
        )}
      >
        <div className="admin-rail-head flex items-center justify-between px-5 pb-3 pt-6">
          <Link
            href="/admin"
            onClick={onNavigate}
            className="group flex min-h-11 items-center gap-3 rounded-full"
          >
            <span className="admin-logo-disc grid h-[3.25rem] w-[3.25rem] flex-none place-items-center rounded-full">
              <svg width="30" height="30" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="text-white">
                <g className="origin-center transition-transform duration-[1600ms] ease-editorial group-hover:rotate-[24deg]">
                  {Array.from({ length: 14 }, (_, i) => (
                    <circle
                      key={i}
                      cx="24"
                      cy="24"
                      r="1.9"
                      fill="currentColor"
                      opacity={i % 2 ? 0.55 : 1}
                      transform={`rotate(${(i * 360) / 14} 24 24) translate(0 -19)`}
                    />
                  ))}
                </g>
                <path d="M15.500 31V17.500l8.500 8 8.500-8V31" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="flex flex-col">
              <span className="text-[1.3rem] font-bold leading-none tracking-tight text-white">Mkenya Asili</span>
              <span className="mt-1.5 text-[0.78rem] font-medium uppercase leading-none tracking-[0.14em] text-white/70">
                Admin
              </span>
            </span>
          </Link>

          <button
            ref={closeRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="-mr-2 grid h-11 w-11 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white xl:hidden"
          >
            <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
              <path d="M1 1l13 13M14 1L1 14" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </div>

        <nav aria-label="Admin sections" className="rail flex-1 overflow-y-auto overscroll-contain px-3.5 py-3">
          <ul>
            {ADMIN_NAV.filter((e) => allowed(e.permission)).map((entry) => (
              <AdminEntry
                key={entry.label}
                entry={entry}
                pathname={pathname}
                allowed={allowed}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </nav>

        {/* The account, pinned to the foot of the rail. */}
        <div className="px-3.5 pb-4 pt-2">
          <AdminAccountCard roles={roles} name={adminName} avatar={adminAvatar} onNavigate={onNavigate} />
        </div>

      </aside>
    </>
  );
}

type AllowedFn = (permission: Permission) => boolean;

function AdminEntry({
  entry,
  pathname,
  allowed,
  onNavigate
}: {
  entry: AdminNavEntry;
  pathname: string;
  allowed: AllowedFn;
  onNavigate: () => void;
}) {
  // A group heading, not a link: the children are the destinations.
  if (isGroup(entry)) {
    const open = entry.items.some(
      (i) => i.href && (pathname === i.href || pathname.startsWith(`${i.href}/`))
    );
    const visible = entry.items.filter((i) => allowed(i.permission));
    return (
      <li className="mb-1">
        <p
          className={clsx(
            "admin-rail-group",
            open && "is-open"
          )}
        >
          {entry.label}
        </p>
        <ul className="space-y-px">
          {visible.map((item) => (
            <li key={item.label}>
              {item.status === "live" && item.href ? (
                <NavLinkItem href={item.href} label={item.label} active={pathname === item.href || pathname.startsWith(`${item.href}/`)} onNavigate={onNavigate} />
              ) : (
                <UnavailableItem label={item.label} blurb={item.blurb} note={item.note} />
              )}
            </li>
          ))}
        </ul>
      </li>
    );
  }

  // A single destination, or an area that does not exist yet.
  if (isLink(entry) && entry.status === "live") {
    const active =
      entry.href === "/admin" ? pathname === "/admin" : pathname === entry.href || pathname.startsWith(`${entry.href}/`);
    return (
      <li className="mb-1">
        <NavLinkItem href={entry.href} label={entry.label} active={active} onNavigate={onNavigate} />
      </li>
    );
  }

  // A promised area. Only the teaser carries a phase note; a link marked coming
  // is a page that is about to exist, and the phase belongs to the area.
  return (
    <li className="mb-1">
      <UnavailableItem
        label={entry.label}
        blurb={entry.blurb}
        note={isLink(entry) ? undefined : entry.note}
      />
    </li>
  );
}

function NavLinkItem({
  href,
  label,
  active,
  onNavigate
}: {
  href: string;
  label: string;
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className="admin-nav-link group flex items-center gap-4 rounded-2xl px-4 py-[0.72rem] text-[1.1rem] font-medium transition-all duration-200"
    >
      <AdminIcon label={label} className="h-[1.75rem] w-[1.75rem] flex-none" />
      {label}
    </Link>
  );
}

/**
 * An area that is specified but not built.
 *
 * Not a link, not a button, not `aria-disabled` on an anchor — inert text. A
 * disabled link that still navigates is a bug waiting to happen, and a
 * placeholder page is worse than an acknowledged absence. The reason is on the
 * element, so it is available on hover and to a screen reader, not only to
 * someone who reads the roadmap.
 */
function UnavailableItem({
  label,
  blurb,
  note
}: {
  label: string;
  blurb?: string;
  note?: string;
}) {
  return (
    <span
      className="admin-nav-soon flex cursor-not-allowed items-center gap-4 rounded-2xl px-4 py-[0.65rem] text-[1.05rem]"
      title={blurb}
    >
      <AdminIcon label={label} className="h-[1.75rem] w-[1.75rem] flex-none" />
      {label}
      {note && (
        <span className="ml-auto text-xs font-semibold uppercase tracking-[0.12em] opacity-60">
          {note}
        </span>
      )}
      <span className="sr-only">— {blurb ?? "not yet available"}</span>
    </span>
  );
}

function AdminAccountCard({
  roles,
  name,
  avatar,
  onNavigate
}: {
  roles: readonly AdminRoleKey[];
  name: string;
  avatar?: string | null;
  onNavigate: () => void;
}) {
  return (
    <Link
      href="/admin/profile"
      onClick={onNavigate}
      className="admin-account-card group flex min-h-11 items-center gap-3 rounded-2xl p-3 transition-colors duration-150"
    >
      <UserAvatar
        name={name}
        src={avatar}
        initialsOf={2}
        className="h-11 w-11 border-2 border-white/25 bg-brand-deep transition-transform duration-200 group-hover:scale-105"
        initialsClassName="text-sm font-semibold text-white"
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[1.05rem] font-semibold leading-tight text-white">{name}</span>
        <span className="mt-1 block truncate text-[0.75rem] font-medium uppercase tracking-[0.1em] text-white/65">
          {roles.includes("SUPER_ADMIN") ? "Super admin" : roles.length === 1 ? roles[0].replace(/_/g, " ") : `${roles.length} roles`}
        </span>
      </span>
      <AdminIcon name="chevronRight" className="h-4 w-4 flex-none text-white/70 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}
