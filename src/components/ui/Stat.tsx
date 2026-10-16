import clsx from "clsx";

/**
 * A figure with an oversized number. Used for live totals across the site, so
 * the treatment is defined once rather than re-invented per page.
 */
export function Stat({
  value,
  label,
  note,
  tone = "light",
  className
}: {
  value: string | number;
  label: string;
  note?: string;
  tone?: "light" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={clsx(
        "border-t pt-4",
        dark ? "border-bone/20" : "border-ink/15",
        className
      )}
    >
      <p
        className={clsx(
          "font-display text-[clamp(2rem,1.3rem+2.1vw,3.05rem)] font-medium leading-[0.95] tabular-nums",
          dark ? "text-bone" : "text-ink"
        )}
      >
        {value}
      </p>
      <p
        className={clsx(
          "mt-2.5 font-mono text-label uppercase tracking-wider",
          dark ? "text-brand-tint" : "text-brand"
        )}
      >
        {label}
      </p>
      {note && (
        <p className={clsx("mt-1.5 text-meta", dark ? "text-bone/55" : "text-stone")}>{note}</p>
      )}
    </div>
  );
}

/** Compact inline key/value, monospaced — the passport/ledger voice. */
export function DataRow({
  k,
  v,
  tone = "light",
  mono = true
}: {
  k: string;
  v: React.ReactNode;
  tone?: "light" | "dark";
  mono?: boolean;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={clsx(
        "flex items-baseline justify-between gap-6 border-b py-3 last:border-b-0",
        dark ? "border-bone/12" : "border-ink/10"
      )}
    >
      <dt
        className={clsx(
          "font-mono text-label uppercase tracking-wider",
          dark ? "text-bone/50" : "text-stone"
        )}
      >
        {k}
      </dt>
      <dd
        className={clsx(
          "text-right text-[0.9375rem]",
          mono && "font-mono tabular-nums",
          dark ? "text-bone" : "text-ink"
        )}
      >
        {v}
      </dd>
    </div>
  );
}
