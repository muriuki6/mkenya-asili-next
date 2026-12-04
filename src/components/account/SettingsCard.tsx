/**
 * One section of the settings page: a white rounded card with a pink round
 * badge, a serif title and a one-line helper. The id is the anchor the side
 * nav jumps to.
 */
export function SettingsCard({
  id,
  title,
  icon,
  helper,
  children
}: {
  id: string;
  title: string;
  icon: React.ReactNode;
  helper?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-h`}
      className="scroll-mt-28 rounded-[1.5rem] bg-white p-5 ring-1 ring-brand/10 shadow-[0_30px_70px_-40px_rgb(var(--hair-rgb)/0.55)] sm:p-6 lg:p-7"
    >
      <header className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="grid h-11 w-11 flex-none place-items-center rounded-full bg-brand-tint/60 text-brand sm:h-12 sm:w-12"
        >
          {icon}
        </span>
        <div className="min-w-0 pt-0.5">
          <h2 id={`${id}-h`} className="font-display text-title-sm text-ink [overflow-wrap:anywhere]">
            {title}
          </h2>
          {helper && <p className="mt-1 max-w-measure text-meta text-stone [overflow-wrap:anywhere]">{helper}</p>}
        </div>
      </header>
      <div className="mt-5">{children}</div>
    </section>
  );
}
