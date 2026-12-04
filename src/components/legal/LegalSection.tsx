import { Children } from "react";
import clsx from "clsx";
import { LegalIcon, type LegalIconName } from "@/components/legal/LegalGlyphs";

/**
 * One section of a legal page: a pink icon tile with a hairline running down
 * from it, the serif heading, and the text. The text is passed in untouched;
 * this only sets it out.
 */
export function LegalSection({ icon, title, children }: { icon: LegalIconName; title: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-[44px_minmax(0,1fr)] gap-x-3.5 border-t border-ink/10 py-5 first:border-t-0 first:pt-0 last:pb-0 sm:grid-cols-[52px_minmax(0,1fr)] sm:gap-x-6 sm:py-6">
      <div className="flex flex-col items-center">
        <span aria-hidden="true" className="grid h-11 w-11 flex-none place-items-center rounded-full bg-brand-tint/60 text-brand sm:h-[52px] sm:w-[52px]">
          <LegalIcon name={icon} size={24} />
        </span>
        <span aria-hidden="true" className="mt-3 hidden w-px flex-1 bg-gradient-to-b from-brand/25 to-transparent sm:block" />
      </div>
      <div className="min-w-0">
        <h2 className="mb-2 [overflow-wrap:anywhere] font-display text-[1.25rem] font-semibold leading-tight text-ink sm:text-[1.4rem]">{title}</h2>
        <div className="max-w-[46rem] [overflow-wrap:anywhere]">{children}</div>
      </div>
    </section>
  );
}

/** A list whose every entry carries its own small icon. Entries are the original `<li>` contents. */
export function LegalIconList({ icons, children }: { icons: LegalIconName[]; children: React.ReactNode }) {
  const items = Children.toArray(children);
  return (
    <ul className="!list-none !pl-0">
      {items.map((item, i) => (
        <li key={i} className={clsx("flex items-start gap-3 !mt-0 border-t border-ink/10 py-3 first:border-t-0 first:pt-1")}>
          <span aria-hidden="true" className="mt-0.5 grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-tint/50 text-brand">
            <LegalIcon name={icons[i % icons.length]} size={19} />
          </span>
          <div className="min-w-0 flex-1">{item}</div>
        </li>
      ))}
    </ul>
  );
}
