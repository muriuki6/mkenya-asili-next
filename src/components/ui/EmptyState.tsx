/**
 * Nothing-here state: a small woven-bead mark, a heading, one line of guidance
 * and (optionally) the action that fixes it. The mark is decorative.
 */
export function EmptyState({
  title,
  body,
  action,
  className
}: {
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={
        className ??
        "rounded-[10px] border border-dashed border-ink/20 bg-ivory/60 px-6 py-14 text-center"
      }
    >
      <div aria-hidden="true" className="mx-auto mb-5 flex items-center justify-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-ink/25" />
        <span className="h-3 w-3 rounded-full bg-brand" />
        <span className="h-2 w-2 rounded-full bg-ink/25" />
      </div>
      <h3 className="font-display text-title-sm text-ink">{title}</h3>
      {body && <p className="mx-auto mt-3 max-w-prose text-[0.9375rem] text-stone">{body}</p>}
      {action && <div className="mt-7 flex justify-center">{action}</div>}
    </div>
  );
}
