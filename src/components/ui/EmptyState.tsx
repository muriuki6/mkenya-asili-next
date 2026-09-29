/** Nothing-here state. Dashed only where it genuinely means "not yet". */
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
    <div className={className ?? "border-y border-dashed border-ink/20 py-14 text-center"}>
      <h3 className="font-display text-title-sm text-ink">{title}</h3>
      {body && <p className="mx-auto mt-3 max-w-prose text-[0.9375rem] text-stone">{body}</p>}
      {action && <div className="mt-7 flex justify-center">{action}</div>}
    </div>
  );
}
