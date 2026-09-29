import Link from "next/link";
import { requireUser } from "@/lib/guard";

const tabs = [
  { href: "/account", label: "Overview" },
  { href: "/account/orders", label: "Orders" },
  { href: "/account/notifications", label: "Notifications" },
  { href: "/account/settings", label: "Settings" }
];

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/account");

  return (
    <div className="shell py-10">
      <nav className="flex gap-1 border-b border-ink/15 mb-8 overflow-x-auto" aria-label="Account">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="px-4 py-3 text-sm font-medium text-stone hover:text-ink whitespace-nowrap border-b-2 border-transparent hover:border-ink/15"
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
