"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { PRIMARY_NAV } from "@/lib/nav";
import { Wordmark } from "@/components/ui/Seal";

type Props = {
  id?: string;
  open: boolean;
  onClose: () => void;
  accountHref: string;
  signedIn: boolean;
  unreadCount?: number;
  firstName: string;
  roleLabel?: string;
  onSignOut: () => void;
};

/**
 * The full-screen navigation for small viewports.
 *
 * A drawer rather than a bottom tab bar: the information architecture has five
 * entries plus account actions, and a tab bar that has to hide half of them
 * stops being navigation. Every link carries a one-line description, which is
 * the whole argument for a drawer over a list of five words.
 */
export function MobileMenu({
  id,
  open,
  onClose,
  accountHref,
  signedIn,
  unreadCount = 0,
  firstName,
  roleLabel,
  onSignOut
}: Props) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // A closed drawer is removed from the tab order and from the accessibility
  // tree entirely: `inert` plus `visibility: hidden`, not just an off-screen
  // transform, so nothing can be reached by keyboard while it is shut.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (open) panel.removeAttribute("inert");
    else panel.setAttribute("inert", "");
  }, [open]);

  // Scroll lock + focus handling while the dialog is open.
  useEffect(() => {
    if (!open) return;

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  return (
    <div
      className={clsx(
        "fixed inset-0 z-[60] lg:hidden",
        open ? "pointer-events-auto visible" : "pointer-events-none invisible"
      )}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className={clsx(
          "absolute inset-0 bg-ink/45 transition-opacity duration-300 ease-editorial",
          open ? "opacity-100" : "opacity-0"
        )}
      />

      <div
        id={id}
        ref={panelRef}
        role="dialog"
        aria-modal={open ? true : undefined}
        aria-label="Site menu"
        className={clsx(
          "absolute inset-y-0 right-0 flex w-full max-w-[27rem] flex-col bg-bone",
          "transition-transform duration-[420ms] ease-editorial will-change-transform",
          open ? "translate-x-0 shadow-[-24px_0_70px_-40px_rgb(20_18_15/0.6)]" : "translate-x-full"
        )}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <Wordmark />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="-mr-2 grid h-11 w-11 place-items-center rounded-[3px] text-ink transition-colors hover:bg-ink/5"
            aria-label="Close menu"
            tabIndex={open ? 0 : -1}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>

        <nav aria-label="Primary" className="flex-1 overflow-y-auto overscroll-contain px-5 py-2">
          <ul>
            {PRIMARY_NAV.map((item, i) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href} className="border-b border-ink/10 last:border-0">
                  <Link
                    href={item.href}
                    onClick={onClose}
                    tabIndex={open ? 0 : -1}
                    aria-current={active ? "page" : undefined}
                    className="group flex items-start gap-4 py-4"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-[0.35rem] font-mono text-xs tabular-nums text-stone"
                    >
                      0{i + 1}
                    </span>
                    <span className="flex-1">
                      <span
                        className={clsx(
                          "block font-display text-[1.4rem] leading-tight transition-colors",
                          active ? "text-brand" : "text-ink group-hover:text-brand"
                        )}
                      >
                        {item.label}
                      </span>
                      <span className="mt-1 block text-meta leading-relaxed text-stone">{item.blurb}</span>
                    </span>
                    {active && <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 rounded-full bg-brand" />}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-7 border-t border-ink/10 pt-6">
            <p className="font-mono text-label uppercase tracking-wider text-stone">
              {signedIn ? `Signed in as ${firstName}` : "Not signed in"}
            </p>

            {signedIn ? (
              <div className="mt-4 flex flex-col gap-2">
                <Link
                  href={accountHref}
                  onClick={onClose}
                  tabIndex={open ? 0 : -1}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] bg-brand px-5 text-[0.875rem] font-medium text-bone transition-colors hover:bg-brand-deep"
                >
                  {roleLabel ?? "Your account"}
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/account/notifications"
                    onClick={onClose}
                    tabIndex={open ? 0 : -1}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[3px] border border-ink/20 px-4 text-[0.875rem] text-ink transition-colors hover:border-ink"
                  >
                    Notifications
                    {unreadCount > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 font-mono text-xs font-medium leading-none text-bone">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </Link>
                  <Link
                    href="/account/wishlist"
                    onClick={onClose}
                    tabIndex={open ? 0 : -1}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-ink/20 px-4 text-[0.875rem] text-ink transition-colors hover:border-ink"
                  >
                    Wishlist
                  </Link>
                  <Link
                    href="/account/settings"
                    onClick={onClose}
                    tabIndex={open ? 0 : -1}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-ink/20 px-4 text-[0.875rem] text-ink transition-colors hover:border-ink"
                  >
                    Settings
                  </Link>
                  <Link
                    href="/cart"
                    onClick={onClose}
                    tabIndex={open ? 0 : -1}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-ink/20 px-4 text-[0.875rem] text-ink transition-colors hover:border-ink"
                  >
                    Cart
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  tabIndex={open ? 0 : -1}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-ink/20 px-5 text-[0.875rem] text-ink transition-colors hover:border-ink"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="mt-4 flex flex-col gap-2">
                <Link
                  href="/register"
                  onClick={onClose}
                  tabIndex={open ? 0 : -1}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] bg-brand px-5 text-[0.875rem] font-medium text-bone transition-colors hover:bg-brand-deep"
                >
                  Join the Circle
                </Link>
                <Link
                  href="/login"
                  onClick={onClose}
                  tabIndex={open ? 0 : -1}
                  className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-ink/20 px-5 text-[0.875rem] text-ink transition-colors hover:border-ink"
                >
                  Sign in
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/search"
                    onClick={onClose}
                    tabIndex={open ? 0 : -1}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-ink/20 px-4 text-[0.875rem] text-ink transition-colors hover:border-ink"
                  >
                    Search
                  </Link>
                  <Link
                    href="/cart"
                    onClick={onClose}
                    tabIndex={open ? 0 : -1}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[3px] border border-ink/20 px-4 text-[0.875rem] text-ink transition-colors hover:border-ink"
                  >
                    Cart
                  </Link>
                </div>
              </div>
            )}
          </div>
        </nav>

        <p className="border-t border-ink/10 px-5 py-4 font-mono text-label uppercase tracking-wider text-stone">
          Nairobi, Kenya · EST 2019
        </p>
      </div>
    </div>
  );
}
