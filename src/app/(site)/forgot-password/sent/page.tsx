import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { BUSINESS } from "@/lib/site";

export const metadata: Metadata = { title: "Check your email" };

export default function ForgotPasswordSentPage({
  searchParams
}: {
  searchParams: { unavailable?: string; dev?: string };
}) {
  const unavailable = searchParams.unavailable === "1";
  // Only ever present when the site runs in development with no email service: the link is printed
  // instead of sent. Production never produces this parameter, and it is ignored there as well.
  const devLink =
    process.env.NODE_ENV === "development" && searchParams.dev && /^https?:\/\/[^\s]+\/reset-password\?token=[\w-]+$/.test(searchParams.dev)
      ? searchParams.dev
      : null;

  return (
    <div className="shell py-14 max-w-md">
      {unavailable ? (
        <>
          <h1 className="text-3xl font-bold">We couldn&rsquo;t send that email</h1>
          <p className="mt-2 text-stone text-sm">
            Password reset by email isn&rsquo;t available right now.
            {BUSINESS.email ? (
              <>
                {" "}Please write to{" "}
                <a href={`mailto:${BUSINESS.email}`} className="font-semibold text-brand underline underline-offset-2">
                  {BUSINESS.email}
                </a>{" "}
                and we&rsquo;ll help you get back in.
              </>
            ) : (
              <> Please contact us and we&rsquo;ll help you get back in.</>
            )}
          </p>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-bold">Check your email</h1>
          <p className="mt-2 text-stone text-sm">
            If an account exists for that address, we&rsquo;ve sent a link to choose a new password. It works for 30
            minutes and once only. If nothing arrives, check your spam folder.
          </p>
        </>
      )}

      {devLink && (
        <div className="mt-6 space-y-3">
          <Alert tone="info">
            Development only: no email service is connected, so the link is shown here (and printed in the server log).
          </Alert>
          <a
            href={devLink}
            className="block text-center min-h-[48px] leading-[48px] rounded-full bg-brand text-bone font-semibold"
          >
            Continue to reset your password
          </a>
        </div>
      )}

      <p className="mt-6 text-sm text-stone">
        <Link href="/login" className="text-brand font-semibold">Back to sign in</Link>
        {unavailable && (
          <>
            {" · "}
            <Link href="/forgot-password" className="text-brand font-semibold">Try again</Link>
          </>
        )}
      </p>
    </div>
  );
}
