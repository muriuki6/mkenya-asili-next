import Link from "next/link";
import { HeaderLogo } from "@/components/layout/HeaderLogo";

const ico = { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const FEATURES = [
  { label: "Secure access", icon: <svg {...ico}><path d="M12 3 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6Z" /><path d="m9 12 2.2 2.2L15.5 10" /></svg> },
  { label: "Track orders", icon: <svg {...ico}><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg> },
  { label: "Exclusive updates", icon: <svg {...ico}><path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" /></svg> },
  { label: "Support artisans", icon: <svg {...ico}><path d="M12 21v-8M12 13c0-4 2.5-6.5 7-7 0 4-2.5 7-7 7ZM12 15c0-3-2-5-6-5.5 0 3 2 5.5 6 5.5Z" /></svg> }
];

/** Woven geometric corner, drawn with hairlines (decorative). */
function Weave({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="square">
      {Array.from({ length: 9 }).map((_, i) => (
        <path key={i} d={`M${-10 + i * 20} 170 L${70 + i * 20} -10`} />
      ))}
    </svg>
  );
}

/**
 * The sign-in screen: a full-page split layout that stands in for the site
 * chrome (header, footer), with the sign-in card on the right. The form itself
 * is passed in, so it keeps posting to the same server action as before.
 */
export function SignInScreen({ registerHref, children }: { registerHref: string; children: React.ReactNode }) {
  return (
    <div className="signin-screen fixed inset-0 z-[80] overflow-y-auto">
      <div className="relative mx-auto flex min-h-full max-w-[1500px] flex-col px-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between gap-4 py-2 sm:py-6">
          <HeaderLogo />
          <p className="text-[0.8125rem] text-stone">
            <span className="hidden sm:inline">New to Mkenya Asili? </span>
            <Link href={registerHref} className="font-semibold text-brand-deep hover:underline">
              Create an account <span aria-hidden="true">&rarr;</span>
            </Link>
          </p>
        </header>

        <div className="relative grid flex-1 items-start gap-10 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:gap-8 lg:pb-0 lg:pt-2">
          <section className="relative z-10 order-2 lg:order-none lg:min-h-[calc(100dvh-6rem)] lg:pl-[7%]">
            <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.18em] text-stone">
              <span aria-hidden="true" className="h-px w-8 bg-brand/50" />
              Welcome back
            </p>
            <h1 className="mt-6 font-display text-[clamp(2.6rem,1.8rem+3vw,4.4rem)] leading-[0.98] text-ink">
              Sign in to<br />Mkenya Asili
            </h1>
            <p className="mt-6 max-w-xs text-[1rem] leading-relaxed text-stone">
              Access your account, track your orders, and be part of the Asili Circle.
            </p>

            <ul className="mt-9 grid max-w-md grid-cols-2 gap-y-6 sm:grid-cols-4">
              {FEATURES.map((f, i) => (
                <li key={f.label} className={`flex flex-col items-center gap-2 text-center text-brand-deep ${i > 0 ? "sm:border-l sm:border-ink/12" : ""}`}>
                  {f.icon}
                  <span className="font-mono text-xs uppercase leading-snug tracking-[0.1em] text-stone">{f.label}</span>
                </li>
              ))}
            </ul>

            {/* The portrait and tagline sit in the left column's lower half. */}
            <div aria-hidden="true" className="signin-portrait pointer-events-none absolute bottom-0 -left-12 hidden w-[680px] lg:block xl:-left-24">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/login-woman.webp" alt="" width={1500} height={813} className="h-auto w-full" />
            </div>
            <p aria-hidden="true" className="signin-script absolute bottom-32 left-[44%] hidden -rotate-[8deg] font-display text-[1.35rem] italic leading-snug text-brand-deep lg:block">
              Authentic African<br />crafts. Real stories.
              <span className="mt-1 block h-[2px] w-28 rounded bg-brand-deep/70" />
            </p>
          </section>

          <section className="relative z-10 order-1 w-full max-w-[560px] justify-self-center lg:order-none lg:justify-self-end">
            <div className="relative overflow-hidden rounded-[18px] border border-ink/10 bg-bone/95 px-6 py-9 shadow-[0_34px_70px_-40px_rgb(60_20_20/0.45)] sm:px-11 sm:py-11">
              <Weave className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 text-[#E9D9C3]" />
              {children}
            </div>
          </section>
        </div>

        <Weave className="pointer-events-none fixed -bottom-16 -right-10 hidden h-[360px] w-[360px] text-[#EFE2D0]/70 lg:block" />
      </div>
    </div>
  );
}
