import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";

export const metadata: Metadata = { title: "Check your email" };

export default function ForgotPasswordSentPage({
  searchParams
}: {
  searchParams: { token?: string };
}) {
  return (
    <div className="shell py-14 max-w-md">
      <h1 className="text-3xl font-bold">Check your email</h1>
      <p className="mt-2 text-stone text-sm">
        If an account exists for that address, a reset link has been sent.
      </p>

      {searchParams.token ? (
        <div className="mt-6 space-y-3">
          <Alert tone="info">
            Email delivery is not yet connected on this account, so your reset link is shown here
            instead of being posted to your inbox. It is valid for one use.
          </Alert>
          <Link
            href={`/reset-password?token=${searchParams.token}`}
            className="block text-center min-h-[48px] leading-[48px] rounded-full bg-brand text-bone font-semibold"
          >
            Continue to reset your password
          </Link>
        </div>
      ) : (
        <p className="mt-6 text-sm text-stone">
          <Link href="/login" className="text-brand font-semibold">Back to sign in</Link>
        </p>
      )}
    </div>
  );
}
