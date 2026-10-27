"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { PRIMARY_NAV, type NavMenu } from "@/lib/nav";
import { HEADER_H } from "./header-dims";
import { beadControl } from "./bead-control";
import { HeaderLogo } from "./HeaderLogo";
import { NavLinkItem } from "./NavLinkItem";
import { HeaderPanel } from "./HeaderPanel";
import NotificationBell, { type NotificationItem } from "./NotificationBell";
import { MobileMenu } from "./MobileMenu";
import { CollectionMenu } from "./menus/CollectionMenu";
import { CommunitiesMenu } from "./menus/CommunitiesMenu";
import { ImpactMenu } from "./menus/ImpactMenu";
import { AccountMenu, type HeaderUser } from "./menus/AccountMenu";
import type { HeaderData } from "@/lib/header-data";

/**
 * How long the pointer may be away from a menu before it closes.
 *
 * Without this, travelling the diagonal from a nav label into a panel that
 * begins a bar-height below it passes through empty page on the way, and the
 * menu dismisses mid-gesture. Long enough to cross a header, short enough that
 * the menu still feels attached to its label rather than to the cursor.
 */
const CLOSE_DELAY = 150;

type Open = NavMenu | "account" | null;

/**
 * The header.
 *
 * The destinations, the order and the responsive behaviour are the ones the
 * information architecture already specified; what changed is everything about
 * how they are shown. Three ideas carry it:
 *
 * 1. The bar is sewn to the page. Its bottom edge is a hairline with a strand of
 *    beads run along it, and a menu panel continues that same seam along its top
 *    edge, so the bar and the menu are one object rather than a bar and a
 *    floating box.
 *
 * 2. One interaction system for all five items. A solid hairline draws out from
 *    the left on hover with a single lead bead at its origin; on the section you
 *    are standing in, the hairline becomes a strand of beads. See `NavLinkItem`.
 *
 * 3. The cluster on the right is beads, not buttons. A circle stays a circle
 *    until touched, then fills. No boxes, no borders, no rounded rectangles.
 *
 * The menus themselves show only what this application actually contains. The
 * collection panel offers the sorts and collections the shop route accepts; the
 * communities panel lists real communities and links only the live ones; the
 * impact panel draws the same ledger the impact page does. None of them offers a
 * category, a filter or a figure that does not exist.
 */
export default function HeaderBar({
  user,
  cartCount,
  unreadCount,
  notifications,
  data,
  onSignOut
}: {
  user: HeaderUser | null;
  cartCount: number;
  unreadCount: number;
  notifications: NotificationItem[];
  data: HeaderData | null;
  onSignOut: () => void | Promise<void>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  // The home hero is a full-bleed dark field, so the header floats over it and
  // only becomes a solid bar once you leave the top of the page. Every other
  // route is solid from the start.
  const isHome = pathname === "/";
  const overlay = isHome && !scrolled;
  const dark = overlay;

  useEffect(() => {
    if (!isHome) {
      setScrolled(true);
      return;
    }
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  // A menu belongs to the page you are on. Changing route retires it, and so
  // does opening the drawer, which is the same navigation one step later.
  useEffect(() => setOpen(null), [pathname]);
  useEffect(() => {
    if (drawerOpen) setOpen(null);
  }, [drawerOpen]);

  const cancelClose = useCallback(() => {
    if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
  }, []);

  const show = useCallback(
    (id: Open) => {
      cancelClose();
      setOpen(id);
    },
    [cancelClose]
  );

  const hideSoon = useCallback(() => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpen(null), CLOSE_DELAY);
  }, [cancelClose]);

  const hide = useCallback(() => {
    cancelClose();
    setOpen(null);
  }, [cancelClose]);

  useEffect(() => cancelClose, [cancelClose]);

  // Pressing anywhere off the bar retires the open menu. The panels are
  // descendants of the bar in the document, so a press inside one does not match
  // and the menu survives until the link in it navigates.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpen(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    // The trigger is the only element that opened the dialog, so focus goes
    // back to it when the dialog closes — whether by Esc, the close button,
    // a backdrop press or a route change.
    window.requestAnimationFrame(() => menuButtonRef.current?.focus());
  }, []);

  return (
    <>
      <header
        ref={headerRef}
        className={clsx(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow] duration-[400ms] ease-editorial",
          HEADER_H,
          !isHome && "sm:top-8",
          overlay
            ? "border-b border-transparent text-bone on-dark"
            : clsx(
                "border-b border-ink/10 text-ink backdrop-blur-md",
                "bg-bone/95 supports-[backdrop-filter]:bg-bone/90",
                scrolled && "shadow-[0_20px_44px_-38px_rgb(20_18_15/0.55)]"
              )
        )}
      >
        {/* The seam: a hairline with a strand of beads sewn along it, so the bar
            is joined to the page rather than sitting on top of it. */}
        {!overlay && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]">
            <span className="bead-thread absolute inset-0 text-ink/30" />
          </span>
        )}

        <div className="shell flex h-full items-center gap-2 sm:gap-4 lg:gap-6">
          <HeaderLogo tone={dark ? "dark" : "light"} condensed={scrolled && !overlay} />

          {/* Hidden below lg, where the drawer takes over. */}
          <nav aria-label="Primary" className="ml-auto hidden lg:block">
            <ul className="flex items-center">
              {PRIMARY_NAV.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const panelId = item.menu ? `nav-panel-${item.menu}` : undefined;
                const isOpen = item.menu !== undefined && open === item.menu;

                return (
                  <li
                    key={item.href}
                    onMouseEnter={item.menu ? () => show(item.menu!) : undefined}
                    onMouseLeave={item.menu ? hideSoon : undefined}
                    onFocus={item.menu ? () => show(item.menu!) : undefined}
                    onBlur={
                      item.menu
                        ? (e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) hideSoon();
                          }
                        : undefined
                    }
                  >
                    <NavLinkItem
                      item={item}
                      active={active}
                      open={isOpen}
                      tone={dark ? "dark" : "light"}
                      panelId={panelId}
                    />

                    {item.menu === "collection" && (
                      <HeaderPanel flush={isHome} id={panelId!} label="The Collection" open={isOpen}>
                        {data ? (
                          <CollectionMenu
                            collections={data.collections}
                            pieces={data.pieces}
                            onNavigate={hide}
                          />
                        ) : (
                          <p className="shell py-8 text-sm text-stone" role="status">
                            Live collection details are temporarily unavailable.
                          </p>
                        )}
                      </HeaderPanel>
                    )}

                    {item.menu === "communities" && (
                      <HeaderPanel flush={isHome} id={panelId!} label="Communities" open={isOpen}>
                        {data ? (
                          <CommunitiesMenu communities={data.communities} onNavigate={hide} />
                        ) : (
                          <p className="shell py-8 text-sm text-stone" role="status">
                            Live community details are temporarily unavailable.
                          </p>
                        )}
                      </HeaderPanel>
                    )}

                    {item.menu === "impact" && (
                      <HeaderPanel flush={isHome} id={panelId!} label="Impact" open={isOpen}>
                        {data ? (
                          <ImpactMenu impact={data.impact} open={isOpen} onNavigate={hide} />
                        ) : (
                          <p className="shell py-8 text-sm text-stone" role="status">
                            Live impact details are temporarily unavailable.
                          </p>
                        )}
                      </HeaderPanel>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* The cluster. Beads, not buttons — see `beadControl`. */}
          <div className={clsx("flex items-center gap-1 lg:ml-2", !overlay && "shrink-0")}>
            <Link href="/search" aria-label="Search the collection" className={clsx("hidden rounded-full sm:grid", isHome && "hidden", beadControl(dark))}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" />
                <path d="m20 20-4.2-4.2" />
              </svg>
            </Link>
            {/* The cart stays in the header on phones so it is one tap away. */}
            <Link
              href="/cart"
              aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
              className={clsx("rounded-full", beadControl(dark))}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="9.5" cy="20" r="1.25" />
                <circle cx="18" cy="20" r="1.25" />
                <path d="M2.5 3h2l2.2 11.2a2 2 0 0 0 2 1.8h8.3a2 2 0 0 0 2-1.7L21 7H6" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-brand px-1 font-mono text-xs font-medium leading-none text-ink">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </Link>

            {/* Phone: the bell and the account trigger move into the drawer.
                Four 44px controls plus the logo cannot fit at 320px. */}
            {user && (
              <div className="sm:hidden">
                <NotificationBell
                  items={notifications}
                  unreadCount={unreadCount}
                  tone={dark ? "dark" : "light"}
                />
              </div>
            )}
            {user && (
              <div className="hidden sm:block">
                <NotificationBell
                  items={notifications}
                  unreadCount={unreadCount}
                  tone={dark ? "dark" : "light"}
                />
              </div>
            )}

            {user && (
              <Link
                href={
                  user.role === "ADMIN"
                    ? "/admin"
                    : user.role === "ARTISAN"
                      ? "/artisan/dashboard"
                      : "/account"
                }
                aria-label={`Your account — ${user.name}`}
                className={clsx(
                  "grid h-11 w-11 flex-none place-items-center rounded-full sm:hidden",
                  "transition-colors duration-300 ease-editorial",
                  dark ? "hover:bg-bone/12" : "hover:bg-ink/8"
                )}
              >
                <UserAvatar
                  name={user.name}
                  src={user.avatarSrc}
                  className="h-8 w-8"
                  initialsClassName="text-xs"
                />
              </Link>
            )}

            {user ? (
              <div
                className="hidden sm:block"
                onMouseEnter={() => show("account")}
                onMouseLeave={hideSoon}
                onFocus={() => show("account")}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) hideSoon();
                }}
              >
                <AccountTrigger
                  name={user.name}
                  avatarSrc={user.avatarSrc}
                  active={open === "account"}
                  dark={dark}
                  onClick={() => (open === "account" ? hide() : show("account"))}
                />

                <HeaderPanel
                  id="nav-panel-account"
                  label="Your account"
                  open={open === "account"}
                  align="card"
                >
                  <AccountMenu
                    user={user}
                    unreadCount={unreadCount}
                    onNavigate={hide}
                    onSignOut={() => {
                      hide();
                      void onSignOut();
                      router.refresh();
                    }}
                  />
                </HeaderPanel>
              </div>
            ) : (
              <SignedOutLinks dark={dark} />
            )}

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-controls="site-menu"
              aria-label="Open menu"
              className={clsx(
                "ml-1 inline-flex h-11 flex-none items-center gap-2 rounded-full px-3 lg:hidden",
                "font-mono text-xs uppercase tracking-[0.12em] transition-colors duration-300 ease-editorial",
                dark
                  ? "text-bone/85 hover:bg-bone/12 hover:text-bone"
                  : "text-ink/80 hover:bg-ink/8 hover:text-ink"
              )}
            >
              <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
                <path d="M0.5 1h15M0.5 6h15M0.5 11h15" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        id="site-menu"
        open={drawerOpen}
        onClose={closeDrawer}
        accountHref={
          user?.role === "ADMIN"
            ? "/admin"
            : user?.role === "ARTISAN"
              ? "/artisan/dashboard"
              : "/account"
        }
        signedIn={Boolean(user)}
        unreadCount={unreadCount}
        firstName={user?.name.split(" ")[0] ?? ""}
        roleLabel={
          user?.role === "ADMIN"
            ? "Admin console"
            : user?.role === "ARTISAN"
              ? "Artisan dashboard"
              : "Your account"
        }
        onSignOut={() => {
          closeDrawer();
          void onSignOut();
          router.refresh();
        }}
      />
    </>
  );
}

/**
 * The account control: a disc holding the visitor's initial, their first name,
 * and a chevron that turns when the popover is open. The disc is a single bead
 * at the same size as the badge on the cart, so the cluster holds together.
 */
function AccountTrigger({
  name,
  avatarSrc,
  active,
  dark,
  onClick
}: {
  name: string;
  avatarSrc?: string | null;
  active: boolean;
  dark: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={active}
      aria-controls="nav-panel-account"
      aria-label={`Account — ${name}`}
      className={clsx(
        "group flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2",
        "transition-colors duration-300 ease-editorial",
        dark ? "hover:bg-bone/12" : "hover:bg-ink/8"
      )}
    >
      <UserAvatar
        name={name}
        src={avatarSrc}
        className={clsx(
          "h-7 w-7 transition-transform duration-[600ms] ease-editorial",
          active ? "scale-105" : "group-hover:scale-105"
        )}
        initialsClassName="text-xs"
      />

      <span
        className={clsx(
          "hidden text-[0.875rem] transition-colors duration-300 lg:block",
          dark ? "text-bone/85" : "text-ink/80"
        )}
      >
        {name.split(" ")[0]}
      </span>

      <svg
        width="8"
        height="8"
        viewBox="0 0 8 8"
        aria-hidden="true"
        className={clsx(
          "hidden flex-none transition-transform duration-300 ease-editorial lg:block",
          dark ? "text-bone/50" : "text-stone",
          active ? "rotate-180" : "rotate-0"
        )}
      >
        <path d="M1 2.5 4 5.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    </button>
  );
}

function SignedOutLinks({ dark }: { dark: boolean }) {
  return (
    <div className="hidden items-center lg:flex">
      <Link
        href="/login"
        className={clsx(
          "rounded-full px-3 py-2 text-[0.875rem] transition-colors duration-300",
          dark ? "text-bone/75 hover:bg-bone/12 hover:text-bone" : "text-stone hover:bg-ink/8 hover:text-ink"
        )}
      >
        Sign in
      </Link>
      <Link
        href="/register"
        className={clsx(
          "ml-1 rounded-full px-4 py-2 text-[0.875rem] font-medium transition-colors duration-300",
          dark ? "bg-bone text-ink hover:bg-brand" : "bg-brand text-bone hover:bg-brand-deep"
        )}
      >
        Join
      </Link>
    </div>
  );
}
