"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar } from "./AdminChrome";
import type { AdminRoleKey } from "@/lib/admin/permissions";

/**
 * The admin shell.
 *
 * A server component already resolved the actor and gated the request; this
 * only owns the rail's open/closed state, which has to live on the client. The
 * authorization decision is not made here and could not be undone by anything
 * in this file.
 */
export function AdminShell({
  roles,
  notificationCount,
  adminName,
  adminAvatar,
  onSignOut,
  children
}: {
  roles: readonly AdminRoleKey[];
  notificationCount: number;
  adminName: string;
  adminAvatar?: string | null;
  onSignOut: () => void | Promise<void>;
  children: ReactNode;
}) {
  const [navOpen, setNavOpen] = useState(false);
  const navButtonRef = useRef<HTMLButtonElement>(null);
  const closeNav = useCallback(() => setNavOpen(false), []);
  // Dismissal (Escape, scrim, close) puts focus back on the control that
  // opened the drawer. Following a link does not: the new page owns focus.
  const dismissNav = useCallback(() => {
    setNavOpen(false);
    window.requestAnimationFrame(() => navButtonRef.current?.focus());
  }, []);

  return (
    <div className="admin-workspace min-h-dvh xl:flex">
      <AdminSidebar
        roles={roles}
        adminName={adminName}
        adminAvatar={adminAvatar}
        mobileOpen={navOpen}
        onCloseMobile={dismissNav}
        onNavigate={closeNav}
      />

      <div className="min-w-0 flex-1">
        <AdminTopbar
          roles={roles}
          navButtonRef={navButtonRef}
          onOpenNav={() => setNavOpen(true)}
          notificationCount={notificationCount}
          adminName={adminName}
          adminAvatar={adminAvatar}
          onSignOut={onSignOut}
        />
        <main id="main" className="px-4 pb-10 pt-6 sm:px-7 2xl:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
