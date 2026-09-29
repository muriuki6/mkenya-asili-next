import { formatUSD } from "@/lib/money";
import { CtaLink } from "@/components/ui/Button";

export default function NotClaimedNotice({
  code,
  priceUSD,
  message
}: {
  code: string;
  priceUSD: number;
  message: string;
}) {
  return (
    <div className="max-w-2xl py-6">
      <p className="eyebrow">Not yet issued</p>
      <h2 className="mt-5 text-title text-ink">This document is not written yet</h2>
      <p className="lede mt-5">{message}</p>
      <div className="mt-9">
        <CtaLink href={`/shop/${code}`}>
          View it in the shop &middot; {formatUSD(priceUSD)}
        </CtaLink>
      </div>
    </div>
  );
}
