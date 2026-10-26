import type { PassportDocData } from "@/lib/passport-doc";
import { ProductImage } from "@/components/ui/ProductImage";
import { IconShield } from "./icons";

/**
 * The certificate, drawn from a PassportDocData. Used by the public page and by
 * the live preview in the admin editor.
 *
 * The wording stays on the right side of what the system can know. A link can
 * be copied, so the stamp says the piece is registered with Mkenya Asili, not
 * that anyone has verified the object in their hand.
 */
export default function CertificateCard({ d }: { d: PassportDocData }) {
  const rows: [string, string][] = [
    ["Bracelet ID", d.code],
    ["Collection", d.collection],
    ["Edition", `${d.editionNumber} of ${d.editionSize}`],
    ["Artisan", d.artisanName],
    ["Community", d.community],
    ["Origin", "Kenya"],
    ["Created", d.createdLong],
    ["Design", d.designName]
  ];
  const corner = "pointer-events-none absolute h-6 w-7 border-amber-300";

  return (
    <article
      className="relative mx-auto w-full max-w-[544px] overflow-hidden rounded-3xl border border-amber-100 bg-white px-8 pb-10 pt-9 shadow-[0_10px_40px_-12px_rgba(120,70,20,0.25)]"
      aria-label={`Certificate for ${d.designName}`}
    >
      <span aria-hidden="true" className={`${corner} left-4 top-4 rounded-tl-lg border-l-2 border-t-2`} />
      <span aria-hidden="true" className={`${corner} right-4 top-4 rounded-tr-lg border-r-2 border-t-2`} />
      <span aria-hidden="true" className={`${corner} bottom-4 left-4 rounded-bl-lg border-b-2 border-l-2`} />
      <span aria-hidden="true" className={`${corner} bottom-4 right-4 rounded-br-lg border-b-2 border-r-2`} />

      <header className="text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-orange-700">Bracelet record</p>
        <p className="mt-1 font-display text-[28px] leading-tight text-sp-red">Mkenya Asili</p>
        <div className="mt-1 flex items-center justify-center gap-3">
          <span aria-hidden="true" className="h-px w-12 bg-amber-300" />
          <p className="text-[8.5px] font-medium uppercase tracking-[0.3em] text-gray-400">Certificate of Authenticity</p>
          <span aria-hidden="true" className="h-px w-12 bg-amber-300" />
        </div>
      </header>

      <div className="mt-7 flex items-center gap-4 rounded-2xl bg-stone-50 p-4">
        <Thumb d={d} />
        <div className="min-w-0">
          <p className="text-[9px] font-medium uppercase tracking-[0.14em] text-gray-400">Design</p>
          <p className="mt-0.5 font-display text-[22px] leading-tight text-sp-red">{d.designName}</p>
          <p className="mt-0.5 text-[12px] text-gray-500">{d.community}</p>
        </div>
      </div>

      <div className="relative mt-7">
        <IconShield className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 text-sp-red opacity-[0.045]" strokeWidth={1.2} />
        <dl className="relative">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-5 border-b border-gray-100 py-3 last:border-b-0">
              <dt className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-gray-400">{k}</dt>
              <dd className="text-right text-[14px] font-semibold text-gray-900">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-6 flex items-center gap-4 border-t border-amber-100 pt-6">
        <span className="grid h-14 w-14 flex-none place-items-center rounded-full bg-gradient-to-br from-[#8b1a1a] to-[#c2410c] text-white shadow-md">
          <IconShield className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-bold text-gray-900">Registered with Mkenya Asili</p>
          <p className="text-[12px] text-gray-500">Mkenya Asili Smart Bracelet</p>
          <p className="mt-0.5 break-all font-mono text-[11.5px] text-orange-700">{d.displayUrl}</p>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-8 border-t border-amber-100 pt-6">
        <div className="border-t border-gray-300 pt-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-gray-500">{d.artisanName}</p>
          <p className="text-[10px] text-gray-400">Artisan</p>
        </div>
        <div className="border-t border-gray-300 pt-2 text-right">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-gray-500">Mkenya Asili</p>
          <p className="text-[10px] text-gray-400">Issued by</p>
        </div>
      </div>
    </article>
  );
}

function Thumb({ d }: { d: PassportDocData }) {
  const cls = "h-[80px] w-[80px] flex-none rounded-xl";
  return <ProductImage imageId={d.imageId} alt={`${d.designName} bracelet`} size="thumb" placeholderSize="sm" className={cls} />;
}
