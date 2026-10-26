import Link from "next/link";
import { BUSINESS } from "@/lib/site";

export const metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default function StoryNotFound() {
  return (
    <div className="sp min-h-screen bg-neutral-50 px-4 py-16">
      <div className="sp-card-shadow mx-auto max-w-md rounded-2xl border border-gray-100 bg-white p-8 text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-amber-600">Mkenya Asili</p>
        <h1 className="mt-4 font-display text-[1.6rem] leading-tight text-sp-red">We couldn&rsquo;t find this page</h1>
        <p className="mt-4 text-[13px] leading-relaxed text-gray-600">
          The code in this link is not on the Mkenya Asili record. The tag may have been mistyped or damaged, or the
          piece may not be a genuine Mkenya Asili bracelet. Please don&rsquo;t treat it as authentic.
        </p>
        <div className="mt-7 flex flex-col gap-3">
          <Link href="/passports" className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-sp-red px-6 text-[13px] font-semibold text-white">
            Browse the register
          </Link>
          <Link href="/contact" className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-gray-200 px-6 text-[13px] font-medium text-gray-800">
            Tell us about this tag
          </Link>
        </div>
        {BUSINESS.email && <p className="mt-5 text-[12px] text-gray-500">Or write to {BUSINESS.email}</p>}
      </div>
    </div>
  );
}
