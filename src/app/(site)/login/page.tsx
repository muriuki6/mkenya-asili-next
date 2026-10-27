import type { Metadata } from "next";
import Link from "next/link";
import { loginAction } from "@/lib/auth-actions";
import { Field, TextInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { AuthSwitch } from "@/components/auth/AuthShell";
import { SignInScreen } from "@/components/auth/SignInScreen";
import { SocialButtons } from "@/components/auth/SocialButtons";
import { PasswordInput } from "@/components/auth/PasswordInput";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({
  searchParams
}: {
  searchParams: { error?: string; next?: string; reset?: string };
}) {
  const registerHref = `/register${searchParams.next ? `?next=${encodeURIComponent(searchParams.next)}` : ""}`;
  return (
    <SignInScreen registerHref={registerHref}>
      <p className="font-mono text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-brand-deep">Sign in</p>
      <h2 className="mt-3 font-display text-[clamp(2rem,1.6rem+1.4vw,2.8rem)] leading-[1.05] text-ink">Welcome back</h2>
      <p className="mt-3 max-w-xs text-[0.9375rem] leading-relaxed text-stone">
        Enter your email and password to access your Mkenya Asili account.
      </p>

      <div className="mt-7">
        {searchParams.reset === "success" && (
          <div className="mb-5"><Alert tone="success">Your password has been reset. Sign in below.</Alert></div>
        )}
        {searchParams.error && (
          <div className="mb-5"><Alert tone="error">{searchParams.error}</Alert></div>
        )}
      </div>

      <form action={loginAction} className="auth-fields space-y-5">
        <input type="hidden" name="next" value={searchParams.next ?? "/account"} />
        <Field label="Email address *" htmlFor="email">
          <div className="relative">
            <MailIcon />
            <TextInput id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="!min-h-[50px] !rounded-[10px] !pl-11" />
          </div>
        </Field>
        <Field label="Password *" htmlFor="password">
          <div className="relative">
            <LockIcon />
            <PasswordInput id="password" name="password" autoComplete="current-password" placeholder="Enter your password" className="!min-h-[50px] !rounded-[10px] !pl-11" />
          </div>
        </Field>
        <p className="text-right">
          <Link href="/forgot-password" className="hit-link justify-end text-[0.8125rem] font-semibold text-brand-deep transition-colors hover:text-brand">
            Forgot your password?
          </Link>
        </p>
        <button type="submit" className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-brand-deep font-semibold text-bone shadow-[0_16px_30px_-18px_rgb(143_23_37/0.9)] transition-colors duration-200 hover:bg-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          Sign in <span aria-hidden="true">&rarr;</span>
        </button>
      </form>
      <SocialButtons next={searchParams.next} />
      <AuthSwitch prompt="Don’t have an account?" href={registerHref} label="Create one" />

      <p className="mt-6 border-t border-ink/12 pt-5 text-[0.75rem] leading-relaxed text-stone">
        By signing in you agree to our terms of sale and to how we document the makers and
        communities whose work we sell.
      </p>
    </SignInScreen>
  );
}

function MailIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-ink">
      <rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6.5L20.5 7" />
    </svg>
  );
}
function LockIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-ink">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </svg>
  );
}
