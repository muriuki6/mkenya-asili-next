import { notFound } from "next/navigation";
import { getBraceletByCode } from "@/lib/queries/bracelet";
import { ProductImage } from "@/components/ui/ProductImage";
import { getDesignImages } from "@/lib/queries/design-images";
import BraceletTabs from "@/components/bracelet/BraceletTabs";
import { Container } from "@/components/ui/Container";
import { Seal } from "@/components/ui/Seal";
import { recordStatus } from "@/lib/passport-status";

/**
 * The passport masthead.
 *
 * Every bracelet gets this treatment whatever its status, so a passport is
 * recognisably a passport before you read a word of it. The status is set in
 * words beside the mark, never as colour alone.
 */
export default async function BraceletLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: { code: string };
}) {
  const bracelet = await getBraceletByCode(params.code);
  if (!bracelet) notFound();

  const status = recordStatus(bracelet.status).label;
  const images = await getDesignImages(bracelet.design.id);

  return (
    <>
      <header className="relative isolate grain bg-ink text-bone on-dark">
        <Container className="pb-10 pt-14 lg:pt-16">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-6">
              <div className="flex-none border border-bone/20 bg-bone/5 p-3">
                <ProductImage imageId={images[0]?.id} alt={`${bracelet.design.name} design`} placeholderSize="sm" className="h-[72px] w-[72px]" />
              </div>

              <div>
                <p className="flex items-center gap-2.5 font-mono text-label uppercase tracking-wider text-brand-tint">
                  <Seal size={16} tone="dark" />
                  Digital passport
                </p>
                <h1 className="mt-3 font-display text-[clamp(1.6rem,1.2rem+1.6vw,2.4rem)] leading-tight text-bone">
                  {bracelet.design.name}
                </h1>
                <p className="mt-2.5 text-[0.9375rem] text-bone/60">
                  {bracelet.artisan.name} &middot; {bracelet.community.name} &middot;{" "}
                  {bracelet.community.county}
                </p>
                <p className="mt-3 font-mono text-label tabular-nums tracking-wider text-bone/60">
                  {bracelet.code} &middot; Edition {bracelet.editionNumber}/{bracelet.editionSize} &middot;{" "}
                  {status}
                </p>
              </div>
            </div>

            <BraceletTabs code={bracelet.code} />
          </div>
        </Container>
      </header>

      <div className="bg-bone text-ink">
        <Container className="py-12 lg:py-16">{children}</Container>
      </div>
    </>
  );
}
