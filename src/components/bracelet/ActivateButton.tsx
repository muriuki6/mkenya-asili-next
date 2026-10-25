"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { activateBracelet } from "@/lib/piece-actions";

const DEFAULT_CLASS = "min-h-[52px] px-7 rounded-full bg-brand text-brand-deep font-semibold inline-flex items-center gap-2";

export default function ActivateButton({ braceletId, className }: { braceletId: string; className?: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  return (
    <div>
      <button
        type="button"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            const res = await activateBracelet(braceletId);
            if (res.ok) {
              router.refresh();
            } else {
              setError(res.error ?? "Couldn't activate this bracelet.");
            }
          })
        }
        className={className ?? DEFAULT_CLASS}
      >
        {isPending ? (
          "Activating..."
        ) : (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="6" cy="12" r="1.6" fill="currentColor" stroke="none" />
              <path d="M10.5 8.5a5 5 0 010 7M14 6a9 9 0 010 12M17.5 3.5a13 13 0 010 17" />
            </svg>
            Tap to activate this bracelet
          </>
        )}
      </button>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
