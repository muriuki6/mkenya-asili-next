import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { PassportTopBar, PassportBottomNav } from "@/components/story/PassportChrome";

/**
 * The passport shell. Deliberately outside the (site) group: a person who has
 * just tapped a bracelet gets a focused, app-like page with its own bottom
 * navigation, not the shop's header and footer.
 */
export default async function PassportLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: { code: string };
}) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const code = view.bracelet.code;
  return (
    <div className="pp min-h-screen bg-[rgb(var(--ivory-dim-rgb))]">
      <PassportTopBar code={code} />
      <main className="mx-auto max-w-2xl px-4 pb-28 pt-5">{children}</main>
      <PassportBottomNav code={code} />
    </div>
  );
}
