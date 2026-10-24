import Link from "next/link";
import { BUSINESS } from "@/lib/site";

export const metadata = { title: "Passport not found", robots: { index: false, follow: false } };

export default function PassportNotFound() {
  return (
    <div className="pp min-h-screen bg-[rgb(var(--ivory-dim-rgb))] px-4 py-16">
      <div className="pp-card mx-auto max-w-md p-8 text-center">
        <p className="pp-eyebrow">Mkenya Asili</p>
        <h1 className="mt-4 font-display text-[1.7rem] leading-tight text-ink">We couldn&rsquo;t find this page</h1>
        <p className="mt-4 text-[0.9375rem] leading-relaxed text-ink/70">
          The code in this link is not on the Mkenya Asili record. The tag may have been mistyped or damaged, or the
          piece may not be a genuine Mkenya Asili bracelet. Please don&rsquo;t treat it as authentic.
        </p>
        <div className="mt-7 flex flex-col gap-3">
          <Link href="/passports" className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-brand px-6 text-[0.9375rem] font-semibold text-white">
            Browse the register
          </Link>
          <Link href="/contact" className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-ink/15 px-6 text-[0.9375rem] font-medium text-ink">
            Tell us about this tag
          </Link>
        </div>
        {BUSINESS.email && (
          <p className="mt-5 text-[0.8125rem] text-ink/60">Or write to {BUSINESS.email}</p>
        )}
      </div>
    </div>
  );
}
