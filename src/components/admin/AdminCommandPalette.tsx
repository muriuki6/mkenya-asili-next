"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { ADMIN_NAV, isGroup, isLink } from "@/lib/admin/nav";
import { can, type AdminRoleKey, type Permission } from "@/lib/admin/permissions";
import { AdminIcon } from "./AdminIcon";

type Entry = { key: string; label: string; hint: string; href: string; icon: string };

/** Pages whose list already filters on `?q=` — the palette can hand a query straight to them. */
const SEARCHABLE: { label: string; href: string; permission: Permission }[] = [
  { label: "pieces", href: "/admin/bracelets", permission: "products.view" as Permission },
  { label: "designs", href: "/admin/designs", permission: "products.view" as Permission },
  { label: "artisans", href: "/admin/artisans", permission: "artisans.view" as Permission },
  { label: "communities", href: "/admin/communities", permission: "communities.view" as Permission },
  { label: "members", href: "/admin/members", permission: "members.view" as Permission },
  { label: "users", href: "/admin/users", permission: "users.view" as Permission },
  { label: "the audit log", href: "/admin/audit", permission: "audit.view" as Permission }
];

/**
 * "Search anything…" — a command palette over what is genuinely searchable.
 *
 * It lists every admin section the signed-in person may open (the same tree and
 * the same permission check as the sidebar, so it can never reveal a page the
 * rail hides) and, once something is typed, offers to run that text through each
 * list page's own search. No index and no new endpoint: it navigates.
 */
export function AdminSearch({ roles }: { roles: readonly AdminRoleKey[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const sections = useMemo<Entry[]>(() => {
    const out: Entry[] = [];
    for (const e of ADMIN_NAV) {
      if (!can(roles, e.permission)) continue;
      if (isGroup(e)) {
        for (const i of e.items) {
          if (i.status === "live" && i.href && can(roles, i.permission))
            out.push({ key: i.href, label: i.label, hint: e.label, href: i.href, icon: i.label });
        }
      } else if (isLink(e) && e.status === "live") {
        out.push({ key: e.href, label: e.label, hint: "Admin", href: e.href, icon: e.label });
      }
    }
    return out;
  }, [roles]);

  const term = q.trim();
  const results = useMemo<Entry[]>(() => {
    const needle = term.toLowerCase();
    const hits = needle
      ? sections.filter((s) => `${s.label} ${s.hint}`.toLowerCase().includes(needle))
      : sections;
    const searches: Entry[] = term
      ? SEARCHABLE.filter((s) => can(roles, s.permission)).map((s) => ({
          key: `q:${s.href}`,
          label: `Search ${s.label} for “${term}”`,
          hint: "Search",
          href: `${s.href}?q=${encodeURIComponent(term)}`,
          icon: "search"
        }))
      : [];
    return [...hits, ...searches];
  }, [sections, term, roles]);

  useEffect(() => setActive(0), [term, open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 20);
      document.body.style.overflow = "hidden";
      return () => {
        clearTimeout(t);
        document.body.style.overflow = "";
      };
    }
    setQ("");
  }, [open]);

  function go(entry?: Entry) {
    if (!entry) return;
    setOpen(false);
    router.push(entry.href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label="Search the admin"
        className="admin-search group flex h-12 w-full max-w-[36rem] items-center gap-3 rounded-full px-5 text-left"
      >
        <AdminIcon name="search" className="h-[1.15rem] w-[1.15rem] flex-none text-ink/60" />
        <span className="min-w-0 flex-1 truncate text-[0.95rem] text-ink/55">Search anything…</span>
        <kbd className="hidden flex-none rounded-lg bg-ink/[0.06] px-2 py-1 font-sans text-[0.7rem] font-medium text-ink/55 sm:block">
          ⌘ K
        </kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search the admin"
          className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[10vh]"
        >
          <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="relative w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-[0_40px_80px_-30px_rgb(20_10_10/0.6)]">
            <div className="flex items-center gap-3 border-b border-ink/10 px-5">
              <AdminIcon name="search" className="h-5 w-5 flex-none text-brand" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((a) => Math.min(a + 1, results.length - 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((a) => Math.max(a - 1, 0));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    go(results[active]);
                  }
                }}
                placeholder="Search anything…"
                aria-label="Search"
                className="h-14 w-full bg-transparent text-[1rem] text-ink outline-none placeholder:text-ink/40"
              />
              <kbd className="flex-none rounded-lg bg-ink/[0.06] px-2 py-1 text-[0.7rem] text-ink/55">Esc</kbd>
            </div>
            <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
              {results.length === 0 && (
                <li className="px-4 py-8 text-center text-[0.9rem] text-stone">Nothing matches “{term}”.</li>
              )}
              {results.map((r, i) => (
                <li key={r.key} role="option" aria-selected={i === active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(r)}
                    className={clsx(
                      "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors",
                      i === active ? "bg-brand/10 text-ink" : "text-ink/80"
                    )}
                  >
                    <span
                      className={clsx(
                        "grid h-9 w-9 flex-none place-items-center rounded-full",
                        i === active ? "bg-brand text-white" : "bg-brand/10 text-brand"
                      )}
                    >
                      <AdminIcon {...(r.icon === "search" ? { name: "search" as const } : { label: r.icon })} className="h-[1.05rem] w-[1.05rem]" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[0.95rem] font-medium">{r.label}</span>
                    <span className="flex-none text-[0.7rem] uppercase tracking-[0.1em] text-stone">{r.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
