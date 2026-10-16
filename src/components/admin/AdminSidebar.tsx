"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  mobileOpen,
  onCloseMobile
}: {
  roles: readonly AdminRoleKey[];
  adminName: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const allowed = (permission: Permission) => can(roles, permission);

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
        className={clsx(
          "admin-rail fixed inset-y-0 left-0 z-50 flex w-[17rem] flex-col border-r border-ink/12 bg-bone",
          "transition-transform duration-300 ease-editorial xl:sticky xl:top-0 xl:z-auto xl:h-dvh xl:translate-x-0 xl:shadow-none",
          mobileOpen ? "translate-x-0 shadow-[0_0_60px_-10px_rgb(20_18_15/0.4)]" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-ink/12 px-5 py-4">
          <Link
            href="/admin"
            onClick={onCloseMobile}
            className="group flex items-center gap-2.5 rounded-[3px]"
          >
            <svg width="22" height="22" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="text-brand-tint">
              <circle cx="24" cy="24" r="22.2" stroke="currentColor" strokeWidth="1" opacity="0.5" />
              <g className="origin-center transition-transform duration-[1600ms] ease-editorial group-hover:rotate-[24deg]">
                {Array.from({ length: 16 }, (_, i) => (
                  <circle
                    key={i}
                    cx="24"
                    cy="24"
                    r="2.05"
                    fill="currentColor"
                    transform={`rotate(${(i * 360) / 16} 24 24) translate(0 -15.6)`}
                  />
                ))}
              </g>
              <path d="M17.4 27.6V20.4l6.6 4.3 6.6-4.3v7.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" />
            </svg>
            <span className="flex flex-col">
              <span className="font-display text-[0.95rem] font-semibold leading-none text-bone">
                Mkenya Asili
              </span>
              {/* ochre-light, not ochre-deep: this label is 8px and sits on
                  charcoal, where the ink weight of ochre fails AA. */}
              <span className="mt-1 font-mono text-[0.5rem] uppercase leading-none tracking-[0.18em] text-brand-tint">
                Admin
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="-mr-2 grid h-9 w-9 place-items-center rounded-[3px] text-stone transition-colors hover:bg-ink/5 hover:text-ink xl:hidden"
          >
            <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
              <path d="M1 1l13 13M14 1L1 14" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </div>

        <nav aria-label="Admin sections" className="rail flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          <ul>
            {ADMIN_NAV.filter((e) => allowed(e.permission)).map((entry) => (
              <AdminEntry
                key={entry.label}
                entry={entry}
                pathname={pathname}
                allowed={allowed}
                onNavigate={onCloseMobile}
              />
            ))}
          </ul>
        </nav>

        {/* The account, pinned to the foot of the rail. */}
        <div className="border-t border-ink/12 px-3 py-3">
          <AdminAccountCard roles={roles} name={adminName} />
        </div>

        {/* The same stitched seam the public header is sewn with. */}
        <span aria-hidden="true" className="bead-thread block h-[2px] w-full text-ink/20" />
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
            "px-3 pb-1.5 pt-3 font-mono text-[0.5625rem] uppercase tracking-[0.16em]",
            open ? "text-ink" : "text-stone"
          )}
        >
          {entry.label}
        </p>
        <ul className="space-y-px">
          {visible.map((item) => (
            <li key={item.label}>
              {item.status === "live" && item.href ? (
                <NavLinkItem href={item.href} label={item.label} active={pathname.startsWith(item.href)} onNavigate={onNavigate} />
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
    const active = pathname === entry.href || pathname.startsWith(`${entry.href}/`);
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
      className={clsx(
        "admin-nav-link group flex items-center gap-2.5 rounded-md py-2 pl-3 pr-2 text-[0.8125rem] transition-all duration-200",
        active
          ? "bg-ink/[0.055] font-medium text-ink"
          : "text-stone hover:bg-ink/[0.04] hover:text-ink"
      )}
    >
      <span aria-hidden="true" className={clsx("grid h-5 w-5 flex-none place-items-center rounded text-[0.68rem] transition-colors", active ? "bg-brand/10 text-brand" : "text-stone group-hover:bg-ink/5 group-hover:text-ink")}>{NAV_MARKS[label] ?? "·"}</span>
      {label}
    </Link>
  );
}

const NAV_MARKS: Record<string, string> = {
  Dashboard: "⌂", Designs: "◇", Pieces: "◈", Stock: "▥", Orders: "↗", Stories: "▤",
  "Featured content": "✦", Communities: "◎", Members: "◉", Artisans: "✳", Impact: "↗",
  Queue: "◌", Passports: "▱", Analytics: "⌁", Users: "♙", Staff: "♧", "Roles & access": "⊞",
  Profile: "◑", "Audit log": "≡", General: "⚙"
};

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
      className="flex cursor-not-allowed items-baseline gap-2 rounded-[3px] py-1.5 pl-3 pr-2 text-[0.8125rem] text-stone/80"
      title={blurb}
    >
      <span aria-hidden="true" className="h-1 w-1 flex-none translate-y-[-1px] rounded-full bg-ink/12" />
      {label}
      {note && (
        <span className="ml-auto font-mono text-[0.5rem] uppercase tracking-[0.12em] text-ink/25">
          {note}
        </span>
      )}
      <span className="sr-only">— {blurb ?? "not yet available"}</span>
    </span>
  );
}

function AdminAccountCard({ roles, name }: { roles: readonly AdminRoleKey[]; name: string }) {
  return (
    <Link
      href="/admin/profile"
      className="group flex items-center gap-2.5 rounded-[3px] px-2 py-2 transition-colors duration-150 hover:bg-ink/[0.04]"
    >
      <span
        aria-hidden="true"
        className="grid h-9 w-9 flex-none place-items-center rounded-full border border-brand-tint/40 bg-brand-deep font-display text-sm text-brand-tint"
      >
        {name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.8125rem] leading-tight text-bone">{name}</span>
        <span className="mt-0.5 block truncate font-mono text-[0.5rem] uppercase tracking-[0.12em] text-brand-tint">
          {roles.includes("SUPER_ADMIN") ? "SUPER ADMIN" : roles.length === 1 ? roles[0].replace(/_/g, " ") : `${roles.length} roles`}
        </span>
      </span>
      <svg
        width="8"
        height="8"
        viewBox="0 0 8 8"
        aria-hidden="true"
        className="flex-none text-stone transition-transform duration-200 group-hover:translate-x-0.5"
      >
        <path d="M1 2.5 4 5.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.3" transform="rotate(-90 4 4)" />
      </svg>
    </Link>
  );
}
