"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { readConsent } from "@/lib/consent";

/** Loads configured analytics only after the visitor has accepted; renders nothing before that. */
export function Analytics({ gaId, plausibleDomain }: { gaId?: string; plausibleDomain?: string }) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    setAllowed(!!readConsent()?.analytics);
    const on = (e: Event) => {
      const ok = !!(e as CustomEvent<{ analytics: boolean }>).detail?.analytics;
      setAllowed(ok);
      // Withdrawal: tell Google's tag to stop sending hits from now on.
      if (gaId) (window as unknown as Record<string, unknown>)[`ga-disable-${gaId}`] = !ok;
    };
    window.addEventListener("ma:consent", on);
    return () => window.removeEventListener("ma:consent", on);
  }, [gaId]);

  if (!allowed) return null;
  return (
    <>
      {gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${gaId.replace(/[^A-Za-z0-9-]/g, "")}',{anonymize_ip:true});`}</Script>
        </>
      )}
      {plausibleDomain && <Script src="https://plausible.io/js/script.js" data-domain={plausibleDomain} strategy="afterInteractive" defer />}
    </>
  );
}
