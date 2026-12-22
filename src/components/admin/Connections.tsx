import { headers } from "next/headers";
import { isConfigured, PROVIDER_IDS, PROVIDER_LABEL, redirectUri } from "@/lib/oauth";
import { mailConfigured } from "@/lib/mailer";
import { availableMethods, demoOrdersAllowed } from "@/lib/payments/config";
import { resolveSiteUrl } from "@/lib/site";
import { card } from "@/components/admin/Ops";

/**
 * What is connected, read from the server's own settings. Only yes/no is shown,
 * never a key. It answers "why doesn't Google sign-in work?" without opening the
 * hosting dashboard: if a service says "Not set up", its keys are missing there.
 */
function Row({ label, ok, detail, yes = "Connected", no = "Not set up" }: { label: string; ok: boolean; detail: React.ReactNode; yes?: string; no?: string }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-t border-ink/10 py-3 first:border-t-0">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{label}</p>
        <p className="mt-0.5 break-words text-[0.8125rem] leading-relaxed text-stone">{detail}</p>
      </div>
      <span
        className={`flex-none rounded-full px-2.5 py-1 font-mono text-xs uppercase tracking-wider ${ok ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}
      >
        {ok ? yes : no}
      </span>
    </li>
  );
}

export function Connections() {
  const h = headers();
  const site = resolveSiteUrl({ env: process.env, headers: (n) => h.get(n) });
  const siteOk = site.source === "environment" || site.source === "vercel-production";
  const pay = availableMethods();
  const origin = site.url;
  return (
    <section className={`${card} lg:col-span-2`}>
      <h2 className="font-display text-xl">Connections</h2>
      <p className="mt-1 text-sm text-stone">
        What this site is connected to. A service shown as &ldquo;Not set up&rdquo; is missing its keys in the hosting settings
        (see SOCIAL-LOGIN.md and DEPLOY-VERCEL.md). Keys themselves are never shown.
      </p>
      <ul className="mt-3">
        <Row
          label="Public site address"
          ok={siteOk}
          detail={
            <>
              {origin}
              {siteOk ? "" : " · taken from the request. Set NEXT_PUBLIC_SITE_URL so sign-in and email links always use your real address."}
            </>
          }
        />
        <Row
          label="Email (password reset)"
          ok={mailConfigured()}
          detail="Needs RESEND_API_KEY and MAIL_FROM. Until then, nobody can reset a password by email."
        />
        {PROVIDER_IDS.map((p) => (
          <Row
            key={p}
            label={`${PROVIDER_LABEL[p]} sign-in`}
            ok={isConfigured(p)}
            detail={
              <>
                Return address to register with {PROVIDER_LABEL[p]}: <span className="font-mono text-xs">{redirectUri(p, origin)}</span>
              </>
            }
          />
        ))}
        <Row label="M-Pesa" ok={pay.mpesa} detail="Needs the MPESA_* settings (see PAYMENTS.md)." />
        <Row label="Card payments (Pesapal)" ok={pay.card} detail="Needs the PESAPAL_* settings (see PAYMENTS.md)." />
        {!pay.mpesa && !pay.card && (
          <Row
            label="Orders without online payment"
            ok={demoOrdersAllowed()}
            yes="Allowed"
            no="Paused"
            detail={
              demoOrdersAllowed()
                ? "Allowed: an order is recorded and payment is arranged directly. Remove ALLOW_DEMO_ORDERS on a live site once payment is connected."
                : "Paused: with no payment connected, checkout takes no orders. Set ALLOW_DEMO_ORDERS=1 only if you want demo orders."
            }
          />
        )}
      </ul>
    </section>
  );
}
