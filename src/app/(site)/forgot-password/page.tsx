import type { Metadata } from "next";
import { forgotPasswordAction } from "@/lib/auth-actions";
import { Field, TextInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage({
  searchParams
}: {
  searchParams: { error?: string };
}) {
  return (
    <div className="shell py-14 max-w-md">
      <h1 className="text-3xl font-bold">Reset your password</h1>
      <p className="mt-2 text-stone text-sm">
        Enter your account email and we&rsquo;ll email you a link to choose a new password.
      </p>
      {searchParams.error && (
        <div className="mt-5"><Alert tone="error">{searchParams.error}</Alert></div>
      )}
      <form action={forgotPasswordAction} className="mt-6 space-y-5">
        <Field label="Email" htmlFor="email">
          <TextInput id="email" name="email" type="email" required autoComplete="email" />
        </Field>
        <button type="submit" className="w-full min-h-[48px] rounded-full bg-brand text-bone font-semibold">
          Send reset link
        </button>
      </form>
    </div>
  );
}
