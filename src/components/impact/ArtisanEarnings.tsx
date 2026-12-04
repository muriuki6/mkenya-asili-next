import { ArtisanGlyph, CommunityGlyph } from "@/components/home/LedgerGlyphs";
import { PillCta } from "@/components/home/PillCta";
import { formatUSD } from "@/lib/money";

function CoinsMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true" focusable="false" className="flex-none">
      <ellipse cx="16" cy="7.500" rx="9" ry="3.600" />
      <path d="M7 11.200v3.300c0 2 4 3.600 9 3.600s9-1.600 9-3.600v-3.300c-2 1.700-5.500 2.600-9 2.600s-7-.9-9-2.600Z" />
      <path d="M7 18.700V22c0 2 4 3.600 9 3.600s9-1.600 9-3.600v-3.300c-2 1.700-5.500 2.600-9 2.600s-7-.9-9-2.600Z" />
    </svg>
  );
}

function ShieldCheck() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="flex-none">
      <path d="M12 3 4.500 6v5.500c0 4.600 3.100 8.200 7.500 9.500 4.400-1.300 7.500-4.900 7.500-9.500V6Z" />
      <path d="m8.800 12 2.400 2.400 4.200-4.600" />
    </svg>
  );
}

const th = "py-3 font-mono text-label font-normal uppercase tracking-wider text-ink";

/**
 * The artisan share of every sale, per maker, as a real table. Under 640px the
 * community moves under the name so two columns are enough.
 */
export function ArtisanEarnings({
  rows
}: {
  rows: { artisanId: string; name: string; communityName: string; earnedUSD: number }[];
}) {
  return (
    <div className="mt-6 overflow-x-auto rounded-[1.75rem] bg-white ring-1 ring-brand/10 shadow-[0_30px_60px_-40px_rgb(var(--hair-rgb)/0.45)]">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Earnings by artisan</caption>
        <thead>
          <tr className="border-b border-ink/10 bg-bone-dim/60">
            <th scope="col" className={`${th} pl-5 pr-3 sm:pl-8`}>
              <span className="inline-flex items-center gap-3">
                <span aria-hidden="true" className="text-brand max-[379px]:hidden"><ArtisanGlyph size={22} /></span>
                Artisan
              </span>
            </th>
            <th scope="col" className={`${th} pr-4 max-sm:hidden`}>
              <span className="inline-flex items-center gap-3">
                <span aria-hidden="true" className="text-brand"><CommunityGlyph size={26} /></span>
                Community
              </span>
            </th>
            <th scope="col" className={`${th} pl-3 pr-5 text-right sm:pr-8`}>
              <span className="inline-flex items-center justify-end gap-3">
                <span aria-hidden="true" className="text-brand max-[379px]:hidden"><CoinsMark /></span>
                Earned
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.artisanId} className="border-b border-ink/10 last:border-b-0">
              <th scope="row" className="py-3 pl-5 pr-3 align-top text-[1rem] font-normal text-ink [overflow-wrap:anywhere] sm:pl-8">
                <span className="block [overflow-wrap:anywhere]">{e.name}</span>
                <span className="mt-0.5 block [overflow-wrap:anywhere] text-[0.875rem] text-stone sm:hidden">{e.communityName}</span>
              </th>
              <td className="py-3 pr-4 text-[1rem] text-stone [overflow-wrap:anywhere] max-sm:hidden">{e.communityName}</td>
              <td className="py-3 pl-3 pr-5 text-right align-top font-display text-[1.2rem] font-semibold lining-nums tabular-nums text-ink sm:pr-8">
                {formatUSD(e.earnedUSD)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The pink note under the table, with the two ways onward. */
export function PassportNote() {
  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-10 gap-y-6 rounded-[1.75rem] bg-brand-tint/50 px-6 py-4 ring-1 ring-brand/10 sm:px-8">
        <div className="flex min-w-0 max-w-2xl flex-1 basis-[16rem] items-center gap-5 text-brand">
          <ShieldCheck />
          <p className="min-w-0 [overflow-wrap:anywhere] text-[0.9375rem] leading-relaxed text-ink">
            Want the split for one specific piece? Every bracelet&rsquo;s own passport carries its individual ledger &mdash;
            artisan, platform and community, for that piece alone.
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3 sm:gap-4">
          <PillCta href="/passports">Browse issued passports</PillCta>
          <PillCta href="/shop" variant="outline">Shop the collection</PillCta>
        </div>
      </div>
      <p className="mt-6 max-w-prose text-meta text-stone">
        Every figure above is computed from the orders placed on this platform and divided under the published split.
        Refunds, if issued, are settled separately.
      </p>
    </>
  );
}
