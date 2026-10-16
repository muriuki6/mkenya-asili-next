"use client";

import { useState, useTransition } from "react";
import { earnShareReward } from "@/lib/bracelet-actions";

export default function ShareButton({
  braceletId,
  url,
  isOwner
}: {
  braceletId: string;
  url: string;
  isOwner: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [pointsMsg, setPointsMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard API can be unavailable (e.g. insecure context); the link
      // is shown in the UI as a fallback, so this is a soft failure.
    }
    if (isOwner) {
      startTransition(async () => {
        const res = await earnShareReward(braceletId);
        if (res.ok && !res.alreadyEarned) setPointsMsg("You earned 50 points for sharing.");
      });
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleShare}
        disabled={isPending}
        className="min-h-[46px] px-5 rounded-full border border-ink/15 text-sm font-semibold inline-flex items-center gap-2"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="2.4" /><circle cx="6" cy="12" r="2.4" /><circle cx="18" cy="19" r="2.4" />
          <path d="M8.1 10.8l7.8-4.4M8.1 13.2l7.8 4.4" />
        </svg>
        {copied ? "Link copied ✓" : "Copy share link"}
      </button>
      {pointsMsg && <p className="mt-1.5 text-xs text-brand font-semibold">{pointsMsg}</p>}
    </div>
  );
}
