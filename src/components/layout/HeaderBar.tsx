"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { Icon } from "@/components/ui/Icon";
import { PRIMARY_NAV, type NavMenu } from "@/lib/nav";
import { BAR_H } from "./header-dims";
import { beadControl } from "./bead-control";
import { AnnouncementBar } from "./AnnouncementBar";
import { HeaderLogo } from "./HeaderLogo";
import { NavLinkItem } from "./NavLinkItem";
import { HeaderPanel } from "./HeaderPanel";
import NotificationBell, { type NotificationItem } from "./NotificationBell";
import { MobileMenu } from "./MobileMenu";
import { SearchPanel } from "./SearchPanel";
import { CollectionMenu } from "./menus/CollectionMenu";
import { CommunitiesMenu } from "./menus/CommunitiesMenu";
import { ImpactMenu } from "./menus/ImpactMenu";
import { AccountMenu, type HeaderUser } from "./menus/AccountMenu";
import type { HeaderData } from "@/lib/header-data";

/**
 * How long the pointer may rest on a label before its menu opens, and how long
 * it may be away before the menu closes. The first stops a menu flashing open as
 * the pointer crosses the bar; the second lets the pointer travel from a label
 * into the panel below it without the menu dismissing mid-gesture.
 */
const OPEN_DELAY = 110;
const CLOSE_DELAY = 150;

type Open = NavMenu | "account" | null;

/**
 * The header: an announcement strip, then the bar.
 *
 * Layout. The strip is the first thing in the page and scrolls away with it. The
 * bar sticks to the top of the window. Nothing is `fixed` and no page needs
 * padding to clear the bar, and there is no offset to keep in step with the
 * strip's height, so the bar cannot end up half hidden whatever the phone, the
 * text size or the browser toolbar does. Its height (`--bar-h`) is set in CSS.
 *
 * The home page. The hero is a full-bleed dark field, so on `/` the bar floats
 * over it (with a soft shade behind it, so it reads on any photograph or crop)
 * and becomes a solid bar after a small scroll. `MainFrame` tucks the page under
 * the bar on that route only.
 *
 * Phones. Below `lg` the bar is the logo, search, cart and menu, each a 44px
 * target, sized from the screen width so every phone gets the same bar. It is
 * always on screen: it does not hide when you scroll.
 *
 * Menus. A label with a menu is a real link plus a chevron button. Hover (with a
 * mouse), Enter or Space on the chevron, and ArrowDown open a small card under
 * the label; Escape closes it and returns focus to its chevron; Left and Right
 * move between labels. On a touch screen, the first tap on such a label opens its
 * card instead of leaving the page, and the card's own links do the navigating.
 */
export default function HeaderBar({
  user,
  cartCount,
  unreadCount,
  notifications,
  data,
  promo,
  onSignOut
}: {
  user: HeaderUser | null;
  cartCount: number;
  unreadCount: number;
  notifications: NotificationItem[];
  data: HeaderData | null;
  promo?: { text: string; href?: string } | null;
  onSignOut: () => void | Promise<void>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [scrolled, setScrolled] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const chevrons = useRef<Partial<Record<NavMenu, HTMLButtonElement | null>>>({});
  const accountBtn = useRef<HTMLButtonElement>(null);
  const searchBtn = useRef<HTMLButtonElement>(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const openTimer = useRef<number | undefined>(undefined);
  const focusPanel = useRef<Open>(null);
  const wasDrawer = useRef(false);
  const wasSearch = useRef(false);

  // The home hero is a full-bleed dark field, so the header floats over it and
  // only becomes a solid bar once you leave the top. Every other route is solid.
  // From lg up only: below lg the home page is the light phone/tablet landing,
  // which sits under a solid white bar.
  const isHome = pathname === "/";
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const overlay = isHome && wide && !scrolled;
  const dark = overlay;

  // Scroll: the bar turns solid after a little distance.
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      setScrolled(window.scrollY > 12);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Everything open belongs to the page you are on.
  useEffect(() => {
    setOpen(null);
    setSearchOpen(false);
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (drawerOpen || searchOpen) setOpen(null);
  }, [drawerOpen, searchOpen]);

  // Give focus back to what opened a dialog once it closes.
  useEffect(() => {
    if (wasDrawer.current && !drawerOpen) menuBtn.current?.focus();
    wasDrawer.current = drawerOpen;
  }, [drawerOpen]);
  useEffect(() => {
    if (wasSearch.current && !searchOpen) searchBtn.current?.focus();
    wasSearch.current = searchOpen;
  }, [searchOpen]);

  const cancelTimers = useCallback(() => {
    if (closeTimer.current !== undefined) window.clearTimeout(closeTimer.current);
    if (openTimer.current !== undefined) window.clearTimeout(openTimer.current);
  }, []);

  const show = useCallback(
    (id: Open) => {
      cancelTimers();
      setOpen(id);
    },
    [cancelTimers]
  );

  const showSoon = useCallback(
    (id: Open) => {
      cancelTimers();
      if (open !== null) setOpen(id);
      else openTimer.current = window.setTimeout(() => setOpen(id), OPEN_DELAY);
    },
    [cancelTimers, open]
  );

  const hideSoon = useCallback(() => {
    cancelTimers();
    closeTimer.current = window.setTimeout(() => setOpen(null), CLOSE_DELAY);
  }, [cancelTimers]);

  const hide = useCallback(() => {
    cancelTimers();
    setOpen(null);
  }, [cancelTimers]);

  useEffect(() => cancelTimers, [cancelTimers]);

  // Pressing anywhere off the header retires the open menu.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpen(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // After ArrowDown opens a panel, move focus into it once it has rendered.
  useEffect(() => {
    if (open && focusPanel.current === open) {
      focusPanel.current = null;
      const id = open === "account" ? "nav-panel-account" : `nav-panel-${open}`;
      requestAnimationFrame(() => {
        document.getElementById(id)?.querySelector<HTMLElement>("a[href], button")?.focus();
      });
    }
  }, [open]);

  const triggerFor = (id: Open): HTMLElement | null | undefined =>
    id === "account" ? accountBtn.current : id ? chevrons.current[id] : null;

  function onHeaderKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (e.key === "Escape" && open) {
      const trigger = triggerFor(open);
      hide();
      trigger?.focus();
      return;
    }

    const target = e.target as HTMLElement;
    const inNav = target.closest("[data-primary-nav]");
    if (inNav && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      const links = Array.from(inNav.querySelectorAll<HTMLElement>("[data-nav-link]"));
      const here = links.findIndex((l) => l === target || l.parentElement?.contains(target));
      if (here >= 0) {
        e.preventDefault();
        const next = links[(here + (e.key === "ArrowRight" ? 1 : -1) + links.length) % links.length];
        next.focus();
      }
    }
    if (inNav && e.key === "ArrowDown") {
      const item = target.closest<HTMLElement>("[data-nav-item]");
      const menu = item?.dataset.menu as NavMenu | undefined;
      if (menu) {
        e.preventDefault();
        focusPanel.current = menu;
        show(menu);
      }
    }
  }

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  return (
    <>
      <AnnouncementBar promo={promo} />

      <div className="sticky top-0 z-50">
        <header
          data-site-header=""
          ref={headerRef}
          onKeyDown={onHeaderKeyDown}
          className={clsx(
            "relative transition-[background-color,border-color,box-shadow] duration-300 ease-editorial",
            BAR_H,
            overlay
              ? "border-b border-transparent bg-gradient-to-b from-ink/55 to-transparent text-bone on-dark"
              : clsx(
                  "border-b border-ink/10 bg-bone text-ink lg:bg-bone/95 lg:backdrop-blur-md",
                  scrolled && "shadow-[0_18px_40px_-34px_rgb(20_18_15/0.55)]"
                )
          )}
        >
          {/* Below lg the bar is measured in px, not rem, so a phone's "larger text" setting
                makes the words bigger but cannot make the bar's controls crowd out the logo. */}
          <div className="shell flex h-full items-center gap-1 max-lg:!px-[clamp(12px,4vw,20px)] sm:gap-2 lg:gap-3">
            <HeaderLogo tone={dark ? "dark" : "light"} condensed={scrolled && !overlay} />

            {/* Hidden below lg, where the drawer takes over. */}
            <nav aria-label="Primary" data-primary-nav="" className="ml-auto hidden lg:block">
              <ul className="flex items-center">
                {PRIMARY_NAV.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const menu = item.menu;
                  const panelId = menu ? `nav-panel-${menu}` : undefined;
                  const isOpen = menu !== undefined && open === menu;

                  return (
                    <li
                      key={item.href}
                      className="relative"
                      data-nav-item=""
                      data-menu={menu}
                      onPointerEnter={menu ? (e) => e.pointerType === "mouse" && showSoon(menu) : undefined}
                      onPointerLeave={menu ? (e) => e.pointerType === "mouse" && hideSoon() : undefined}
                    >
                      <NavLinkItem
                        item={item}
                        active={active}
                        open={isOpen}
                        tone={dark ? "dark" : "light"}
                        panelId={panelId}
                        chevronRef={menu ? (el) => void (chevrons.current[menu] = el) : undefined}
                        onToggle={menu ? () => (isOpen ? hide() : show(menu)) : undefined}
                        onLinkClick={
                          menu
                            ? (e) => {
                                // On a touch screen the first tap opens the panel; the second
                                // (or the panel's own link) goes to the section.
                                const touch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
                                if (touch && !isOpen) {
                                  e.preventDefault();
                                  show(menu);
                                }
                              }
                            : undefined
                        }
                      />

                      {menu === "collection" && (
                        <HeaderPanel id={panelId!} label="The Collection" open={isOpen} width="w-[41rem]">
                          {data ? (
                            <CollectionMenu
                              collectionLinks={data.collectionLinks}
                              categories={data.categories}
                              pieces={data.pieces}
                              onNavigate={hide}
                            />
                          ) : (
                            <p className="p-5 text-sm text-stone" role="status">
                              Live collection details are temporarily unavailable.
                            </p>
                          )}
                        </HeaderPanel>
                      )}

                      {menu === "communities" && (
                        <HeaderPanel id={panelId!} label="Communities" open={isOpen} width="w-[26rem]">
                          {data ? (
                            <CommunitiesMenu communities={data.communities} onNavigate={hide} />
                          ) : (
                            <p className="p-5 text-sm text-stone" role="status">
                              Live community details are temporarily unavailable.
                            </p>
                          )}
                        </HeaderPanel>
                      )}

                      {menu === "impact" && (
                        <HeaderPanel id={panelId!} label="Impact" open={isOpen} width="w-[34rem]">
                          {data ? (
                            <ImpactMenu impact={data.impact} open={isOpen} onNavigate={hide} />
                          ) : (
                            <p className="p-5 text-sm text-stone" role="status">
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

            {/* The cluster. Each control is a 44px target. */}
            <div className="ml-auto flex shrink-0 items-center lg:ml-1">
              <span aria-hidden="true" className={clsx("mx-3 hidden h-9 w-px min-[1440px]:block", dark ? "bg-bone/30" : "bg-brand/35")} />
              <button
                ref={searchBtn}
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search"
                aria-haspopup="dialog"
                aria-expanded={searchOpen}
                aria-controls="site-search"
                className={beadControl(dark, "max-[339px]:hidden")}
              >
                <Icon name="search" size={20} strokeWidth={1.5} />
              </button>

              {user && (
                <Link href="/account/wishlist" aria-label="Wishlist" className={clsx("hidden xl:grid", beadControl(dark))}>
                  <Icon name="heart" size={20} strokeWidth={1.5} />
                </Link>
              )}

              {user && (
                <div className="hidden lg:block">
                  <NotificationBell items={notifications} unreadCount={unreadCount} tone={dark ? "dark" : "light"} />
                </div>
              )}

              {user ? (
                <div
                  className="relative hidden lg:block"
                  onPointerEnter={(e) => e.pointerType === "mouse" && showSoon("account")}
                  onPointerLeave={(e) => e.pointerType === "mouse" && hideSoon()}
                >
                  <AccountTrigger
                    buttonRef={accountBtn}
                    name={user.name}
                    avatarSrc={user.avatarSrc}
                    active={open === "account"}
                    dark={dark}
                    onClick={() => (open === "account" ? hide() : show("account"))}
                  />

                  <HeaderPanel id="nav-panel-account" label="Your account" open={open === "account"} align="end" width="w-[21rem]">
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

              <Link
                href="/cart"
                aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
                className={beadControl(dark)}
              >
                <Icon name="cart" size={20} strokeWidth={1.5} />
                {cartCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 font-mono text-[0.75rem] font-medium leading-none text-bone"
                  >
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
              </Link>

              <button
                ref={menuBtn}
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-expanded={drawerOpen}
                aria-controls="site-menu"
                aria-haspopup="dialog"
                aria-label="Open menu"
                className={clsx("lg:hidden", beadControl(dark))}
              >
                <Icon name="menu" size={22} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </header>
      </div>

      <SearchPanel
        id="site-search"
        open={searchOpen}
        onClose={closeSearch}
        collections={data?.collectionLinks ?? []}
        categories={data?.categories ?? []}
        popular={data?.popular ?? { heading: "New Arrivals", items: [] }}
      />

      <MobileMenu
        id="site-menu"
        open={drawerOpen}
        onClose={closeDrawer}
        onSearch={() => setSearchOpen(true)}
        user={user}
        unreadCount={unreadCount}
        cartCount={cartCount}
        data={data}
        onSignOut={() => {
          closeDrawer();
          void onSignOut();
          router.refresh();
        }}
      />
    </>
  );
}

/** The account control: the visitor's picture or initial, their first name from xl, and a chevron. */
function AccountTrigger({
  buttonRef,
  name,
  avatarSrc,
  active,
  dark,
  onClick
}: {
  buttonRef: React.RefObject<HTMLButtonElement>;
  name: string;
  avatarSrc?: string | null;
  active: boolean;
  dark: boolean;
  onClick: () => void;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      aria-expanded={active}
      aria-controls="nav-panel-account"
      aria-label={`Account, ${name}`}
      className={clsx(
        "group flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-1.5 xl:pl-1.5 xl:pr-3",
        "transition-colors duration-200 ease-editorial",
        dark ? "hover:bg-bone/12" : "hover:bg-ink/8"
      )}
    >
      <UserAvatar
        name={name}
        src={avatarSrc}
        className={clsx("h-8 w-8 transition-transform duration-300 ease-editorial", active ? "scale-105" : "group-hover:scale-105")}
        initialsClassName="text-[0.75rem]"
      />
      <span className={clsx("hidden max-w-[7rem] truncate text-[0.9375rem] xl:block", dark ? "text-bone/90" : "text-ink/85")}>
        {name.split(" ")[0]}
      </span>
      <Icon
        name="chevronDown"
        size={14}
        strokeWidth={1.8}
        className={clsx("hidden transition-transform duration-200 xl:block", dark ? "text-bone/60" : "text-ink/50", active && "rotate-180")}
      />
    </button>
  );
}

function SignedOutLinks({ dark }: { dark: boolean }) {
  return (
    <div className="hidden items-center lg:flex">
      <Link
        href="/login"
        aria-label="Sign in"
        className={clsx("xl:hidden", beadControl(dark))}
      >
        <Icon name="user" size={20} strokeWidth={1.5} />
      </Link>
      <Link
        href="/login"
        className={clsx(
          "hidden min-h-11 items-center rounded-full px-3 text-[0.9375rem] transition-colors duration-200 xl:inline-flex",
          dark ? "text-bone/85 hover:bg-bone/12 hover:text-bone" : "text-ink/75 hover:bg-ink/8 hover:text-ink"
        )}
      >
        Sign in
      </Link>
      <Link
        href="/register"
        className={clsx(
          "ml-1 inline-flex min-h-11 items-center rounded-full px-4 text-[0.9375rem] font-medium transition-colors duration-200",
          dark ? "bg-bone text-ink hover:bg-brand-tint" : "bg-brand text-bone hover:bg-brand-deep"
        )}
      >
        Join
      </Link>
    </div>
  );
}
