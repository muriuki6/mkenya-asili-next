"use client";

import { useState, type ReactNode } from "react";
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
  children
}: {
  roles: readonly AdminRoleKey[];
  notificationCount: number;
  adminName: string;
  children: ReactNode;
}) {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="admin-workspace min-h-dvh bg-bone xl:flex">
      <AdminSidebar
        roles={roles}
        adminName={adminName}
        mobileOpen={navOpen}
        onCloseMobile={() => setNavOpen(false)}
      />

      <div className="min-w-0 flex-1">
        <AdminTopbar
          roles={roles}
          onOpenNav={() => setNavOpen(true)}
          notificationCount={notificationCount}
        />
        <main id="main" className="px-4 py-6 sm:px-7 sm:py-8 2xl:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
