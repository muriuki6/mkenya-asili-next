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
    <form method="get" action={action} className="flex gap-2">
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="min-h-[42px] w-64 max-w-full rounded-lg border border-ink/15 bg-bone px-3 text-sm"
      />
      <button type="submit" className="min-h-[42px] px-4 rounded-lg border border-ink/15 text-sm font-semibold">
        Search
      </button>
    </form>
  );
}
