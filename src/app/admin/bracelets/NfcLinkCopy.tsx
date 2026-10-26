"use client";

import { useState } from "react";

export default function NfcLinkCopy({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setFailed(false);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setFailed(true);
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p className="min-w-0 flex-1 break-all font-mono text-[.65rem] text-stone select-all">NFC link: {url}</p>
      <button
        type="button"
        onClick={copyLink}
        className="shrink-0 text-xs font-medium text-brand underline underline-offset-4"
        aria-label={`Copy NFC link for ${url}`}
      >
        {copied ? "Copied ✓" : "Copy link"}
      </button>
      {failed && <span role="status" className="w-full text-xs text-stone">Copy unavailable; select the link text to copy it.</span>}
    </div>
  );
}
