"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { PRIMARY_NAV, type NavLink } from "@/lib/nav";
import { Wordmark } from "@/components/ui/Seal";
import { Icon } from "@/components/ui/Icon";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { lockScroll, trapTab } from "./scroll-lock";
import type { HeaderData } from "@/lib/header-data";
import type { HeaderUser } from "./menus/AccountMenu";

type Props = {
  id?: string;
  open: boolean;
  onClose: () => void;
  onSearch: () => void;
  user: HeaderUser | null;
  unreadCount: number;
  cartCount: number;
  data: HeaderData | null;
  onSignOut: () => void;
};

const ACCOUNT_LINKS = [
  { href: "/account/orders", label: "Orders" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/settings", label: "Settings" },
];

const row =
  "group flex min-h-11 items-center rounded-[3px] py-2.5 text-[1rem] transition-colors duration-150";

/**
 * The navigation for phones and tablets, a drawer from the right.
 *
 * A drawer rather than a tab bar: the site has six sections plus account
 * actions, and a bar that has to hide half of them stops being navigation. The
 * two sections that have a menu on desktop (The Collection and Communities) are
 * accordions here, so the same places are reachable without a second screen.
 *
 * The account block at the bottom depends on who is signed in. It only presents
 * links; every route checks the visitor's role on the server.
 */
export function MobileMenu({
  id,
  open,
  onClose,
  onSearch,
  user,
  unreadCount,
  cartCount,
  data,
  onSignOut,
}: Props) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tab = open ? 0 : -1;

  // Scroll lock, focus and Escape while open. Focus returns to the menu button in HeaderBar.
  useEffect(() => {
    if (!open) return;
    const unlock = lockScroll();
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      trapTab(e, panelRef.current);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [open, onClose]);

  const isHere = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);
  const roleHref =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "ARTISAN"
        ? "/artisan/dashboard"
        : "/account";
  const roleLabel =
    user?.role === "ADMIN"
      ? "Admin console"
      : user?.role === "ARTISAN"
        ? "Artisan dashboard"
        : "Your account";

  const liveCommunities = (data?.communities ?? []).filter(
    (c) => c.status === "ACTIVE",
  );

  return (
    <div
      className={clsx(
        "fixed inset-0 z-[60] lg:hidden",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className={clsx(
          "absolute inset-0 bg-ink/50 transition-opacity duration-300 ease-editorial motion-reduce:transition-none",
          open ? "opacity-100" : "opacity-0",
        )}
      />

      <div
        id={id}
        ref={panelRef}
        role="dialog"
        aria-modal={open ? true : undefined}
        aria-label="Site menu"
        className={clsx(
          "absolute inset-y-0 right-0 flex w-full max-w-[26rem] flex-col bg-bone",
          "transition-transform duration-[360ms] ease-editorial will-change-transform motion-reduce:transition-none",
          open
            ? "translate-x-0 shadow-[-24px_0_70px_-40px_rgb(20_18_15/0.6)]"
            : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-ink/10 py-2 pl-5 pr-2">
          <Wordmark />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            tabIndex={tab}
            aria-label="Close menu"
            className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-ink/8"
          >
            <Icon name="x" size={20} strokeWidth={1.5} />
          </button>
        </div>

        {/*
          One scroll area holds everything under the title. The account block and legal
          links used to be pinned at the bottom, which on a short phone (or one held
          sideways) left almost no room for the menu itself. Now only the sign-in
          buttons stay in view, and everything else scrolls.
        */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <nav aria-label="Primary" className="px-5 pb-3 pt-4">
            <button
              type="button"
              tabIndex={tab}
              onClick={() => {
                onClose();
                onSearch();
              }}
              className="flex min-h-12 w-full items-center gap-3 rounded-full border border-ink/15 px-4 text-left text-[1rem] text-ink/60 transition-colors hover:border-ink/35"
            >
              <Icon
                name="search"
                size={19}
                strokeWidth={1.5}
                className="text-ink/60"
              />
              Search the collection
            </button>

            <ul className="mt-3">
              <li className="border-b border-ink/10">
                <Link
                  href="/"
                  onClick={onClose}
                  tabIndex={tab}
                  aria-current={pathname === "/" ? "page" : undefined}
                  className={clsx(
                    row,
                    "gap-3 pl-3",
                    pathname === "/" ? "text-brand" : "text-ink",
                  )}
                >
                  <Icon name="home" size={19} strokeWidth={1.5} />
                  Home
                </Link>
              </li>

              {PRIMARY_NAV.map((item) => {
                const here = isHere(item.href);
                if (item.menu === "collection") {
                  return (
                    <Group
                      key={item.href}
                      item={item}
                      here={here}
                      tab={tab}
                      startOpen={here}
                      drawerOpen={open}
                    >
                      <SubLink
                        href="/shop"
                        label="Every piece"
                        onClose={onClose}
                        tab={tab}
                        pathname={pathname}
                        strong
                      />
                      <SubLink
                        href="/collections"
                        label="All collections"
                        onClose={onClose}
                        tab={tab}
                        pathname={pathname}
                      />
                      <SubLink
                        href="/shop?sort=newest"
                        label="Newest arrivals"
                        onClose={onClose}
                        tab={tab}
                        pathname={pathname}
                        exact
                      />
                      {(data?.collectionLinks.length ?? 0) > 0 && (
                        <SubHeading>Collections</SubHeading>
                      )}
                      {data?.collectionLinks.map((c) => (
                        <SubLink
                          key={c.slug}
                          href={`/collections/${encodeURIComponent(c.slug)}`}
                          label={c.label}
                          onClose={onClose}
                          tab={tab}
                          pathname={pathname}
                        />
                      ))}
                      {(data?.categories.length ?? 0) > 0 && (
                        <SubHeading>Categories</SubHeading>
                      )}
                      {data?.categories.map((c) => (
                        <SubLink
                          key={c}
                          href={`/shop?category=${encodeURIComponent(c)}`}
                          label={c}
                          onClose={onClose}
                          tab={tab}
                          pathname={pathname}
                          exact
                        />
                      ))}
                    </Group>
                  );
                }
                if (item.menu === "communities") {
                  return (
                    <Group
                      key={item.href}
                      item={item}
                      here={here}
                      tab={tab}
                      startOpen={here}
                      drawerOpen={open}
                    >
                      <SubLink
                        href="/communities"
                        label="All communities"
                        onClose={onClose}
                        tab={tab}
                        pathname={pathname}
                        strong
                      />
                      {liveCommunities.map((c) => (
                        <SubLink
                          key={c.slug}
                          href={`/communities/${encodeURIComponent(c.slug)}`}
                          label={c.name}
                          onClose={onClose}
                          tab={tab}
                          pathname={pathname}
                        />
                      ))}
                    </Group>
                  );
                }
                return (
                  <li
                    key={item.href}
                    className="border-b border-ink/10 last:border-0"
                  >
                    <Link
                      href={item.href}
                      onClick={onClose}
                      tabIndex={tab}
                      aria-current={here ? "page" : undefined}
                      className={clsx(
                        "relative block py-3 pl-3",
                        here &&
                          "before:absolute before:inset-y-3 before:left-0 before:w-0.5 before:rounded-full before:bg-brand",
                      )}
                    >
                      <span
                        className={clsx(
                          "block font-display text-[1.25rem] leading-tight",
                          here ? "text-brand" : "text-ink",
                        )}
                      >
                        {item.label}
                      </span>
                      <span className="mt-1 block text-[0.875rem] leading-relaxed text-stone">
                        {item.blurb}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {!user && (
            <div className="sticky bottom-0 z-10 grid grid-cols-2 gap-2 border-t border-ink/10 bg-bone px-5 py-3">
              <Link
                href="/register"
                onClick={onClose}
                tabIndex={tab}
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-4 text-[0.9375rem] font-medium text-bone transition-colors hover:bg-brand-deep"
              >
                Join the Circle
              </Link>
              <Link
                href="/login"
                onClick={onClose}
                tabIndex={tab}
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-ink/25 px-4 text-[0.9375rem] text-ink transition-colors hover:border-ink"
              >
                Sign in
              </Link>
            </div>
          )}

          <div className="border-t border-ink/10 bg-bone px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
            {user && (
              <>
                <Link
                  href={roleHref}
                  onClick={onClose}
                  tabIndex={tab}
                  className="group flex min-h-14 items-center gap-3 rounded-[3px]"
                >
                  <UserAvatar
                    name={user.name}
                    src={user.avatarSrc}
                    className="h-10 w-10"
                    initialsClassName="text-[0.875rem]"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[1rem] font-medium leading-tight text-ink">
                      {user.name}
                    </span>
                    <span className="mt-1 block font-mono text-[0.75rem] uppercase tracking-wider text-brand">
                      {roleLabel}
                    </span>
                  </span>
                  <Icon
                    name="chevronRight"
                    size={18}
                    className="ml-auto text-ink/40"
                  />
                </Link>
                <ul className="mt-1 grid grid-cols-2 gap-x-3">
                  {ACCOUNT_LINKS.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        onClick={onClose}
                        tabIndex={tab}
                        className="flex min-h-11 items-center justify-between gap-2 rounded-[3px] text-[0.9375rem] text-ink/80 transition-colors hover:text-ink"
                      >
                        {l.label}
                        {l.href === "/account/notifications" &&
                          unreadCount > 0 && (
                            <span className="font-mono text-[0.75rem] tabular-nums text-brand-deep">
                              {unreadCount}
                            </span>
                          )}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href="/cart"
                      onClick={onClose}
                      tabIndex={tab}
                      className="flex min-h-11 items-center justify-between gap-2 rounded-[3px] text-[0.9375rem] text-ink/80 transition-colors hover:text-ink"
                    >
                      Cart
                      {cartCount > 0 && (
                        <span className="font-mono text-[0.75rem] tabular-nums text-brand-deep">
                          {cartCount}
                        </span>
                      )}
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onSignOut}
                      tabIndex={tab}
                      className="flex min-h-11 items-center rounded-[3px] text-[0.9375rem] text-stone transition-colors hover:text-ink"
                    >
                      Sign out
                    </button>
                  </li>
                </ul>
              </>
            )}

            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[0.75rem] uppercase tracking-wider text-stone">
              <Link
                href="/contact"
                onClick={onClose}
                tabIndex={tab}
                className="inline-flex min-h-8 items-center hover:text-ink"
              >
                Contact
              </Link>
              <Link
                href="/terms"
                onClick={onClose}
                tabIndex={tab}
                className="inline-flex min-h-8 items-center hover:text-ink"
              >
                Terms
              </Link>
              <Link
                href="/privacy"
                onClick={onClose}
                tabIndex={tab}
                className="inline-flex min-h-8 items-center hover:text-ink"
              >
                Privacy
              </Link>
              <span className="ml-auto">Nairobi, Kenya · EST 2019</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** An accordion for a section that has a menu on desktop. */
function Group({
  item,
  here,
  tab,
  startOpen,
  drawerOpen,
  children,
}: {
  item: NavLink;
  here: boolean;
  tab: number;
  startOpen: boolean;
  /** Each time the drawer opens, the section you are in starts expanded. */
  drawerOpen: boolean;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(startOpen);
  useEffect(() => {
    if (drawerOpen) setExpanded(startOpen);
  }, [drawerOpen, startOpen]);
  const bodyId = `drawer-group-${item.menu}`;
  return (
    <li className="border-b border-ink/10">
      <button
        type="button"
        tabIndex={tab}
        aria-expanded={expanded}
        aria-controls={bodyId}
        onClick={() => setExpanded((v) => !v)}
        className={clsx(
          "relative flex w-full items-center justify-between gap-4 py-3 pl-3 text-left",
          here &&
            "before:absolute before:inset-y-3 before:left-0 before:w-0.5 before:rounded-full before:bg-brand",
        )}
      >
        <span>
          <span
            className={clsx(
              "block font-display text-[1.25rem] leading-tight",
              here ? "text-brand" : "text-ink",
            )}
          >
            {item.label}
          </span>
          <span className="mt-1 block text-[0.875rem] leading-relaxed text-stone">
            {item.blurb}
          </span>
        </span>
        <span className="grid h-11 w-11 flex-none place-items-center text-ink/60">
          <Icon
            name={expanded ? "minus" : "plus"}
            size={18}
            strokeWidth={1.5}
          />
        </span>
      </button>
      <div
        id={bodyId}
        className={clsx(
          "grid transition-[grid-template-rows] duration-300 ease-editorial motion-reduce:transition-none",
          expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div
          className={clsx(
            "overflow-hidden",
            expanded
              ? "visible [transition:visibility_0s]"
              : "invisible [transition:visibility_0s_linear_300ms]",
          )}
        >
          <ul className="pb-3 pl-3">{children}</ul>
        </div>
      </div>
    </li>
  );
}

function SubHeading({ children }: { children: React.ReactNode }) {
  return (
    <li className="pb-1 pt-4 font-mono text-[0.75rem] uppercase tracking-wider text-stone">
      {children}
    </li>
  );
}

function SubLink({
  href,
  label,
  onClose,
  tab,
  pathname,
  strong,
  exact,
}: {
  href: string;
  label: string;
  onClose: () => void;
  tab: number;
  pathname: string;
  strong?: boolean;
  /** Query-string links have no path of their own, so they are never "current". */
  exact?: boolean;
}) {
  const path = href.split("?")[0];
  const here =
    !exact &&
    (pathname === path || pathname.startsWith(`${path}/`)) &&
    !href.includes("?");
  return (
    <li>
      <Link
        href={href}
        onClick={onClose}
        tabIndex={tab}
        aria-current={here ? "page" : undefined}
        className={clsx(
          "flex min-h-11 items-center rounded-[3px] text-[1rem] transition-colors duration-150",
          strong ? "font-medium" : "",
          here ? "text-brand" : "text-ink/85 hover:text-ink",
        )}
      >
        {label}
      </Link>
    </li>
  );
}
