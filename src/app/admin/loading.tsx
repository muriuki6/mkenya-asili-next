export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="h-8 w-64 animate-pulse rounded bg-ink/10" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (<div key={i} className="h-28 animate-pulse rounded-[20px] bg-white" />))}
      </div>
      <div className="mt-6 h-72 animate-pulse rounded-[20px] bg-white" />
    </div>
  );
}
