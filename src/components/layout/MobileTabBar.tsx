"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

/**
 * The phone and tablet's bottom tab bar: Home, Collections, Wishlist,
 * Notifications, Account. Below `lg` only; from `lg` up the header carries all
 * of this and the bar is not rendered at all.
 *
 * Every tab is a plain link to a page that already exists. The unread count on
 * Notifications is the same number the header's bell shows, passed down from the
 * layout; it is shown only when it is above zero.
 *
 * The bar is sized in px, like the header below `lg`, so a larger text setting
 * makes the labels bigger without making the bar grow past the screen.
 * Pages that bring their own fixed bottom bar (a product's buy bar, the cart and
 * checkout bars) do not get this one, so the two never sit on top of each other.
 */

type IconProps = { active: boolean };

const stroke = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false
};

function HomeIcon({ active }: IconProps) {
  return (
    <svg {...stroke} className="h-[22px] w-[22px] flex-none" fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.14 : 0}>
      <path d="M3.500 11 12 3.800 20.500 11" />
      <path d="M5.500 9.500V20h13V9.500" />
      <path d="M10 20v-5.500h4V20" />
    </svg>
  );
}

function CollectionIcon({ active }: IconProps) {
  return (
    <svg {...stroke} className="h-[22px] w-[22px] flex-none" fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.14 : 0}>
      <rect x="3.500" y="3.500" width="7" height="7" rx="1.500" />
      <rect x="13.500" y="3.500" width="7" height="7" rx="1.500" />
      <rect x="3.500" y="13.500" width="7" height="7" rx="1.500" />
      <rect x="13.500" y="13.500" width="7" height="7" rx="1.500" />
    </svg>
  );
}

function HeartIcon({ active }: IconProps) {
  return (
    <svg {...stroke} className="h-[22px] w-[22px] flex-none" fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.14 : 0}>
      <path d="M12 20.500S3.500 15 3.500 9.200A4.700 4.700 0 0 1 12 6.700a4.700 4.700 0 0 1 8.500 2.500C20.500 15 12 20.500 12 20.500Z" />
    </svg>
  );
}

function BellIcon({ active }: IconProps) {
  return (
    <svg {...stroke} className="h-[22px] w-[22px] flex-none" fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.14 : 0}>
      <path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 2h-15Z" />
      <path d="M10 21h4" />
    </svg>
  );
}

function PersonIcon({ active }: IconProps) {
  return (
    <svg {...stroke} className="h-[22px] w-[22px] flex-none" fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.14 : 0}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.500 20.500c.8-3.800 3.700-6 7.500-6s6.700 2.200 7.500 6" />
    </svg>
  );
}

type Tab = {
  key: string;
  label: string;
  href: string;
  Icon: (p: IconProps) => React.JSX.Element;
  match: (path: string) => boolean;
};

const WISHLIST = "/account/wishlist";
const NOTIFICATIONS = "/account/notifications";

const TABS: Tab[] = [
  { key: "home", label: "Home", href: "/", Icon: HomeIcon, match: (p) => p === "/" },
  {
    key: "collections",
    label: "Collections",
    href: "/shop",
    Icon: CollectionIcon,
    match: (p) => p === "/shop" || p.startsWith("/collections")
  },
  { key: "wishlist", label: "Wishlist", href: WISHLIST, Icon: HeartIcon, match: (p) => p.startsWith(WISHLIST) },
  {
    key: "notifications",
    label: "Notifications",
    href: NOTIFICATIONS,
    Icon: BellIcon,
    match: (p) => p.startsWith(NOTIFICATIONS)
  },
  {
    key: "account",
    label: "Account",
    href: "/account",
    Icon: PersonIcon,
    match: (p) => p.startsWith("/account") && !p.startsWith(WISHLIST) && !p.startsWith(NOTIFICATIONS)
  }
];

/** Routes that bring their own fixed bottom bar. */
const OWN_BAR = [/^\/shop\/.+/, /^\/cart/, /^\/checkout/];

export function MobileTabBar({ unreadCount }: { unreadCount: number }) {
  const pathname = usePathname() ?? "/";
  if (OWN_BAR.some((re) => re.test(pathname))) return null;

  return (
    <>
      {/* Keeps the end of every page (the footer) clear of the fixed bar. */}
      <div aria-hidden="true" className="h-[calc(64px+env(safe-area-inset-bottom))] lg:hidden" />
      <nav
        aria-label="Quick links"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_30px_-22px_rgb(var(--hair-rgb)/0.55)] lg:hidden"
      >
        <ul className="mx-auto grid h-[64px] max-w-[40rem] grid-cols-5">
          {TABS.map(({ key, label, href, Icon, match }) => {
            const active = match(pathname);
            const badge = key === "notifications" && unreadCount > 0;
            return (
              <li key={key} className="min-w-0">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "relative flex h-full min-w-0 flex-col items-center justify-center gap-[3px] px-0.5 transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
                    active ? "text-brand" : "text-ink/70 hover:text-ink"
                  )}
                >
                  <span className="relative">
                    <Icon active={active} />
                    {badge && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-2 -top-1.5 grid h-[16px] min-w-[16px] place-items-center rounded-full bg-brand px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white"
                      >
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate text-[11px] font-medium leading-tight max-[359px]:text-[9.5px] max-[359px]:tracking-tight">
                    {label}
                    {badge && <span className="sr-only">, {unreadCount} unread</span>}
                  </span>
                  <span
                    aria-hidden="true"
                    className={clsx(
                      "absolute inset-x-[22%] bottom-1 h-[3px] rounded-full transition-colors duration-200",
                      active ? "bg-brand" : "bg-transparent"
                    )}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
