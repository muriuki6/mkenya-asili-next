"use client";

import { useState } from "react";
import { TextArea } from "@/components/account/SettingsFields";

/** The "My story" box, with a live count so the 280-character limit is never a surprise. */
export function BioField({ defaultValue }: { defaultValue: string }) {
  const [len, setLen] = useState(defaultValue.length);
  return (
    <div>
      <TextArea
        id="bio"
        name="bio"
        defaultValue={defaultValue}
        maxLength={280}
        rows={4}
        className="min-h-[130px]"
        describedBy="bio-count"
        onChange={(e) => setLen(e.target.value.length)}
      />
      <p id="bio-count" aria-live="polite" className={`mt-1.5 text-right text-meta ${len >= 260 ? "text-brand-deep" : "text-stone"}`}>
        {len} / 280
      </p>
    </div>
  );
}
