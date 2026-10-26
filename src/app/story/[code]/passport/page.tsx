import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { loadPassportDoc } from "@/lib/queries/passport-doc";
import { passportMetadata } from "@/lib/passport-meta";
import { getCurrentUser } from "@/lib/auth";
import { formatUSD } from "@/lib/money";
import { Screen } from "@/components/story/Bits";
import PassportCard from "@/components/story/PassportCard";
import ActivateButton from "@/components/bracelet/ActivateButton";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Passport");
}

export default async function PassportPage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet } = view;
  const user = await getCurrentUser();
  const isOwner = Boolean(user && bracelet.ownerId === user.id);
  const doc = bracelet.status === "ACTIVATED" ? await loadPassportDoc(view, user?.id ?? null) : null;

  return (
    <Screen bg="bg-[#262221]">
      <div className="mx-auto max-w-[576px] px-4 pb-6 pt-7">
        <header className="text-center">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.3em] text-sp-gold">Mkenya Asili</p>
          <h1 className="mt-2 font-display text-[30px] leading-tight text-white">Bracelet Passport</h1>
          <p className="mt-1.5 text-[12.5px] text-gray-400">Your bracelet&rsquo;s digital identity</p>
        </header>

        <div className="mt-6 sp-rise">
          {doc ? (
            <PassportCard d={doc} />
          ) : (
            <section className="rounded-2xl border border-white/10 bg-[#2b2726] p-6 text-center text-white">
              {bracelet.status === "SOLD" && isOwner ? (
                <>
                  <p className="font-display text-[20px]">Ready to activate</p>
                  <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-gray-400">
                    This is your bracelet. Activate it to write its passport, unlock its stories and earn the first-tap points.
                  </p>
                  <div className="mx-auto mt-5 max-w-xs">
                    <ActivateButton
                      braceletId={bracelet.id}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-[13px] font-semibold text-white disabled:opacity-60"
                    />
                  </div>
                </>
              ) : bracelet.status === "SOLD" ? (
                <>
                  <p className="font-display text-[20px]">Awaiting first tap</p>
                  <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-gray-400">
                    This bracelet has been sold and is waiting to be activated. Its passport is written when its owner taps to activate it.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-display text-[20px]">Not written yet</p>
                  <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-gray-400">
                    A passport is written when the piece is bought and activated. Until then this bracelet is on the Mkenya Asili record and available.
                  </p>
                  <Link href={`/shop/${bracelet.code}`} className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-sp-red px-5 text-[12.5px] font-semibold text-white">
                    View in the shop &middot; {formatUSD(bracelet.priceUSD)}
                  </Link>
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </Screen>
  );
}
