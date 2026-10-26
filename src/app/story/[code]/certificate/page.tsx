import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { loadPassportDoc } from "@/lib/queries/passport-doc";
import { passportMetadata } from "@/lib/passport-meta";
import { LINK_LIMIT_NOTE } from "@/lib/passport-status";
import { getCurrentUser } from "@/lib/auth";
import { formatUSD } from "@/lib/money";
import { Screen } from "@/components/story/Bits";
import CertificateCard from "@/components/story/CertificateCard";
import CertificateActions from "@/components/story/CertificateActions";
import { IconInfo } from "@/components/story/icons";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code, "Certificate");
}

export default async function CertificatePage({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet } = view;
  const user = await getCurrentUser();
  const issued = bracelet.status !== "IN_STOCK";
  const doc = issued ? await loadPassportDoc(view, user?.id ?? null) : null;

  return (
    <Screen bg="bg-[#faf9f7]">
      <div className="sp-print-area mx-auto max-w-[576px] px-4 pb-6 pt-7">
        <header className="text-center">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.3em] text-gray-400">Mkenya Asili</p>
          <h1 className="mt-2 font-display text-[30px] leading-tight text-sp-red">Certificate of Authenticity</h1>
          <p className="mt-1.5 text-[12.5px] text-gray-500">
            {issued ? "Registered to this one piece, and unique to it" : "Issued once this piece has an owner"}
          </p>
        </header>

        <div className="mt-6 sp-rise">
          {doc ? (
            <CertificateCard d={doc} />
          ) : (
            <section className="sp-card-shadow rounded-2xl border border-gray-100 bg-white p-6 text-center">
              <p className="font-display text-[19px] text-sp-red">Not issued yet</p>
              <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-gray-600">
                A certificate is written when this bracelet has an owner. It is drawn from the bracelet&rsquo;s own record, so it can never claim more than the record holds.
              </p>
              <Link href={`/shop/${bracelet.code}`} className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-sp-red px-5 text-[12.5px] font-semibold text-white">
                View in the shop &middot; {formatUSD(bracelet.priceUSD)}
              </Link>
            </section>
          )}
        </div>

        {doc && (
          <>
            <div className="mx-auto max-w-[544px]"><CertificateActions /></div>
            <p className="px-2 text-center text-[11.5px] text-gray-500">
              This certificate is registered to bracelet {bracelet.code} and is unique to this piece.
            </p>

            <details className="no-print mx-auto mt-5 max-w-[544px] rounded-xl border border-gray-100 bg-white p-3.5 text-[11.5px] text-gray-600">
              <summary className="flex min-h-[32px] cursor-pointer items-center gap-1.5 font-medium text-sp-red">
                <IconInfo className="h-3.5 w-3.5" /> What this does and doesn&rsquo;t prove
              </summary>
              <p className="mt-2 leading-relaxed">{LINK_LIMIT_NOTE}</p>
              <p className="mt-3 font-semibold text-gray-800">It records</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 leading-relaxed">
                <li>That a named artisan of {bracelet.community.name} made this piece.</li>
                <li>That it is edition {bracelet.editionNumber} of {bracelet.editionSize}.</li>
                <li>That it is the piece held under record {bracelet.code}.</li>
              </ul>
              <p className="mt-3 font-semibold text-gray-800">It does not claim</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 leading-relaxed">
                <li>That the materials carry any third-party certification.</li>
                <li>That the artisan holds a state-issued maker&rsquo;s licence.</li>
                <li>That ownership transfers with the bracelet.</li>
              </ul>
            </details>
          </>
        )}
      </div>
    </Screen>
  );
}
