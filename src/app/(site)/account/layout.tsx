import { requireUser } from "@/lib/guard";
import { AccountTabs } from "@/components/account/AccountTabs";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/account");

  return (
    <div className="shell py-8 md:py-10">
      <AccountTabs />
      {children}
    </div>
  );
}
