import type { Metadata } from "next";
import { registerAction } from "@/lib/auth-actions";
import { Field, TextInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { AuthShell, AuthSwitch } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage({
  searchParams
}: {
  searchParams: { error?: string; next?: string };
}) {
  const loginHref = `/login${searchParams.next ? `?next=${encodeURIComponent(searchParams.next)}` : ""}`;
  return (
    <AuthShell
      variant="split"
      eyebrow="Create an account"
      title={<>Become part<br />of Mkenya Asili.</>}
      lede="Join to track your bracelets, keep a wishlist and be part of the Asili Circle."
      photo="craft-bracelet"
      caption="Join a community that creates lasting change. Authentic crafts. Real people. A stronger tomorrow."
    >
      {searchParams.error && (
        <div className="mb-5"><Alert tone="error">{searchParams.error}</Alert></div>
      )}

      <form action={registerAction} className="auth-fields space-y-5">
        <input type="hidden" name="next" value={searchParams.next ?? "/account"} />
        <Field label="Full name *" htmlFor="name">
          <TextInput id="name" name="name" required autoComplete="name" placeholder="e.g. John Mwangi" className="min-h-[48px]" />
        </Field>
        <Field label="Email address *" htmlFor="email">
          <TextInput id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="min-h-[48px]" />
        </Field>
        <Field label="Password *" htmlFor="password" hint="At least 8 characters.">
          <PasswordInput id="password" name="password" minLength={8} autoComplete="new-password" placeholder="Create a strong password" />
        </Field>
        <button type="submit" className="min-h-[50px] w-full rounded-full bg-brand font-semibold text-bone transition-colors duration-200 hover:bg-brand-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          Create account
        </button>
      </form>
      <AuthSwitch prompt="Already have an account?" href={loginHref} label="Sign in" />
    </AuthShell>
  );
}
