"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="shell py-24" role="alert">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-5 text-display-2 text-ink">We could not load this page.</h1>
      <p className="lede mt-5 max-w-xl">It is not you. Try again, and if it keeps happening, come back in a few minutes.{error.digest ? <span className="mt-2 block font-mono text-[0.75rem] text-stone">Reference: {error.digest}</span> : null}</p>
      <div className="mt-8 flex flex-wrap gap-4">
        <button type="button" onClick={reset} className="inline-flex min-h-[48px] items-center rounded-[10px] bg-brand px-6 text-[0.9375rem] font-medium text-white hover:bg-brand-deep">Try again</button>
        <Link href="/" className="inline-flex min-h-[48px] items-center rounded-[10px] border border-ink/25 px-6 text-[0.9375rem] font-medium text-ink hover:border-ink">Go home</Link>
      </div>
    </div>
  );
}
