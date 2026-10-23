"use client";

import { useEffect } from "react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="max-w-prose rounded-[20px] bg-white p-8 shadow-[0_18px_40px_-34px_rgb(60_20_20/0.5)]">
      <h1 className="font-display text-[1.4rem] text-ink">This screen could not be loaded</h1>
      <p className="mt-3 text-[0.9375rem] text-stone">Nothing was changed. Try again; if it keeps happening, note the reference below and check the audit log.</p>
      {error.digest && <p className="mt-2 font-mono text-[0.75rem] text-stone">Reference: {error.digest}</p>}
      <button type="button" onClick={reset} className="admin-btn mt-5">Try again</button>
    </div>
  );
}
