import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { Container } from "@/components/ui/Container";
import { BUSINESS, hasContactDetails } from "@/lib/site";

// Rendered per request so that, with no contact details configured, notFound() is a real 404 (not a cached soft-404).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach Mkenya Asili."
};

/** Only exists when real contact details are configured; it never shows invented ones. */
export default function ContactPage() {
  if (!hasContactDetails) notFound();
  const waDigits = BUSINESS.whatsapp?.replace(/[^\d]/g, "");
  return (
    <>
      <PageHeader eyebrow="Get in touch" title="Contact us" lede="Questions about a piece, an order or your account." />
      <Container width="narrow" className="pb-20 pt-4">
        <dl className="max-w-xl divide-y divide-ink/10 text-[1rem]">
          {BUSINESS.email && (<div className="flex justify-between gap-6 py-4"><dt className="text-stone">Email</dt><dd><a className="text-brand underline" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></dd></div>)}
          {BUSINESS.phone && (<div className="flex justify-between gap-6 py-4"><dt className="text-stone">Phone</dt><dd><a className="text-brand underline" href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`}>{BUSINESS.phone}</a></dd></div>)}
          {BUSINESS.whatsapp && waDigits && (<div className="flex justify-between gap-6 py-4"><dt className="text-stone">WhatsApp</dt><dd><a className="text-brand underline" href={`https://wa.me/${waDigits}`}>{BUSINESS.whatsapp}</a></dd></div>)}
          {BUSINESS.address && (<div className="flex justify-between gap-6 py-4"><dt className="text-stone">Address</dt><dd className="text-right">{BUSINESS.address}</dd></div>)}
        </dl>
      </Container>
    </>
  );
}
