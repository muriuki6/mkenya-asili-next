import type { Metadata } from "next";
import Link from "next/link";
import { loginAction } from "@/lib/auth-actions";
import { Field, TextInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage({
  searchParams
}: {
  searchParams: { error?: string; next?: string; reset?: string };
}) {
  return (
    <div className="shell py-14 max-w-md">
      <h1 className="text-3xl font-bold">Sign in</h1>
      <p className="mt-1 text-stone text-sm">
        New here?{" "}
        <Link href={`/register${searchParams.next ? `?next=${searchParams.next}` : ""}`} className="text-brand font-semibold">
          Create an account
        </Link>
      </p>

      {searchParams.reset === "success" && (
        <div className="mt-5"><Alert tone="success">Your password has been reset. Sign in below.</Alert></div>
      )}
      {searchParams.error && (
        <div className="mt-5"><Alert tone="error">{searchParams.error}</Alert></div>
      )}

      <form action={loginAction} className="mt-6 space-y-5">
        <input type="hidden" name="next" value={searchParams.next ?? "/account"} />
        <Field label="Email" htmlFor="email">
          <TextInput id="email" name="email" type="email" required autoComplete="email" />
        </Field>
        <Field label="Password" htmlFor="password">
          <TextInput id="password" name="password" type="password" required autoComplete="current-password" />
        </Field>
        <p className="text-right">
          <Link href="/forgot-password" className="text-xs text-stone hover:text-brand">
            Forgot your password?
          </Link>
        </p>
        <button type="submit" className="w-full min-h-[48px] rounded-full bg-brand text-bone font-semibold">
          Sign in
        </button>
      </form>

      <p className="mt-8 border-t border-ink/15 pt-5 text-xs leading-relaxed text-stone">
        By signing in you agree to our terms of sale and to how we document the makers and
        communities whose work we sell.
      </p>
    </div>
  );
}
