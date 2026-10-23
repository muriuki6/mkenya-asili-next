"use client";

import type { ReactNode } from "react";
import { AdminIcon } from "./AdminIcon";

/**
 * A GET filter bar: a search field with an icon, any number of dropdowns, and
 * optional trailing actions. Changing a dropdown submits at once, so staff do
 * not have to find a Filter button; pressing Enter in the search box does the
 * same. It is a plain form — the URL is the state — so it works without script.
 */
export function FilterBar({
  action,
  q,
  placeholder,
  children,
  trailing
}: {
  action: string;
  q?: string;
  placeholder: string;
  children?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <form
      method="get"
      action={action}
      onChange={(e) => {
        if ((e.target as HTMLElement).tagName === "SELECT") e.currentTarget.requestSubmit();
      }}
      className="admin-filterbar flex flex-wrap items-center gap-3"
    >
      <label className="relative min-w-[14rem] flex-1 basis-64">
        <span className="sr-only">Search</span>
        <AdminIcon name="search" className="pointer-events-none absolute left-4 top-1/2 h-[1.05rem] w-[1.05rem] -translate-y-1/2 text-ink/50" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder={placeholder}
          className="h-12 w-full rounded-xl border border-[rgb(236_221_215)] bg-white pl-11 pr-4 text-[0.95rem] text-ink placeholder:text-ink/45 focus:border-brand focus:outline-none"
        />
      </label>
      {children}
      {trailing}
    </form>
  );
}

export function FilterSelect({
  name,
  label,
  value,
  options
}: {
  name: string;
  label: string;
  value?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        name={name}
        defaultValue={value ?? ""}
        className="h-12 min-w-[8.5rem] cursor-pointer appearance-none rounded-xl border border-[rgb(236_221_215)] bg-white pl-4 pr-10 text-[0.95rem] text-ink focus:border-brand focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <AdminIcon name="chevronDown" className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink/60" />
    </label>
  );
}
