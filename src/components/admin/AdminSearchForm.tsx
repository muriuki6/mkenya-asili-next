export default function AdminSearchForm({
  action,
  placeholder,
  defaultValue
}: {
  action: string;
  placeholder: string;
  defaultValue?: string;
}) {
  return (
    <form method="get" action={action} className="flex w-full max-w-md gap-2">
      <input
        type="search"
        name="q"
        aria-label={placeholder || "Search"}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="min-h-11 min-w-0 flex-1 rounded-lg border border-ink/15 bg-bone px-3 text-base sm:text-sm"
      />
      <button type="submit" className="min-h-11 flex-none rounded-lg border border-ink/15 px-4 text-base font-semibold sm:text-sm">
        Search
      </button>
    </form>
  );
}
