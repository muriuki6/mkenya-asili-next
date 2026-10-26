"use client";

import { useState } from "react";
import { IconDownload, IconShield } from "./icons";

/**
 * Save PDF opens the browser's print dialog (choose "Save as PDF"); the page's
 * print styles show only the certificate. Share uses the phone's share sheet
 * when there is one and otherwise copies the link.
 */
export default function CertificateActions() {
  const [note, setNote] = useState<string | null>(null);

  async function share() {
    const url = window.location.href;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: document.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNote("Link copied");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setNote("Copy the address from your browser to share it");
    }
    setTimeout(() => setNote(null), 3000);
  }

  return (
    <div className="no-print">
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/60 px-4 text-[13px] font-semibold text-orange-800 transition-colors hover:bg-amber-50"
        >
          <IconDownload className="h-4 w-4" />
          Save PDF
        </button>
        <button
          type="button"
          onClick={share}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sp-red px-4 text-[13px] font-semibold text-white transition-colors hover:bg-sp-deep"
        >
          <IconShield className="h-4 w-4" />
          Share Certificate
        </button>
      </div>
      <p className="mt-2 h-4 text-center text-[11px] text-gray-500" role="status" aria-live="polite">{note}</p>
    </div>
  );
}
