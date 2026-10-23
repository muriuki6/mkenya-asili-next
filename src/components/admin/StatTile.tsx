import clsx from "clsx";
import { Icon, type IconName } from "@/components/ui/Icon";

const TONES = {
  brand: "bg-brand/10 text-brand-deep",
  ok: "bg-[#e3efe6] text-[#2f6b45]",
  warn: "bg-[#fbeed8] text-[#8a5a12]",
  danger: "bg-brand/10 text-brand-deep",
  neutral: "bg-ivory-dim text-ink/70"
} as const;

/** A summary figure with an icon in a tinted circle, used across admin list pages. Real numbers only. */
export function StatTile({
  icon,
  value,
  label,
  note,
  tone = "brand",
  className
}: {
  icon: IconName;
  value: string | number;
  label: string;
  note?: string;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <div className={clsx("rounded-[14px] border border-line bg-white p-4 sm:p-5", className)}>
      <span className={clsx("grid h-10 w-10 place-items-center rounded-full", TONES[tone])}>
        <Icon name={icon} />
      </span>
      <p className="mt-3 font-display text-[1.75rem] leading-none tabular-nums text-ink">{value}</p>
      <p className="mt-1.5 text-[0.8125rem] text-stone">{label}</p>
      {note && <p className="mt-0.5 text-[0.6875rem] text-stone/80">{note}</p>}
    </div>
  );
}
