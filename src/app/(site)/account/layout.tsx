import { requireUser } from "@/lib/guard";
import { AccountTabs } from "@/components/account/AccountTabs";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/account");

  return (
    <div className="account-shell shell py-5 md:py-7">
      <AccountTabs />
      {children}
    </div>
  );
}
