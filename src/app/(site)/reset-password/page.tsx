import type { Metadata } from "next";
import { resetPasswordAction } from "@/lib/auth-actions";
import { Field, TextInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Set a new password" };

export default function ResetPasswordPage({
  searchParams
}: {
  searchParams: { token?: string; error?: string };
}) {
  if (!searchParams.token) {
    return (
      <div className="shell py-14 max-w-md">
        <EmptyState title="Missing reset token" body="Request a new password reset link." />
      </div>
    );
  }

  return (
    <div className="shell py-14 max-w-md">
      <h1 className="text-3xl font-bold">Set a new password</h1>
      {searchParams.error && (
        <div className="mt-5"><Alert tone="error">{searchParams.error}</Alert></div>
      )}
      <form action={resetPasswordAction} className="mt-6 space-y-5">
        <input type="hidden" name="token" value={searchParams.token} />
        <Field label="New password" htmlFor="password" hint="At least 8 characters.">
          <TextInput id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        </Field>
        <button type="submit" className="w-full min-h-[48px] rounded-full bg-brand text-bone font-semibold">
          Update password
        </button>
      </form>
    </div>
  );
}
