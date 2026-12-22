import type { Metadata } from "next";
import Link from "next/link";
import { resetPasswordAction } from "@/lib/auth-actions";
import { Field, TextInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { passwordResets } from "@/db/schema";
import { hashResetToken } from "@/lib/reset-token";

export const metadata: Metadata = { title: "Set a new password" };

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams: { token?: string; error?: string };
}) {
  if (!searchParams.token) {
    return (
      <div className="shell py-14 max-w-md">
        <h1 className="sr-only">Set a new password</h1>
        <EmptyState title="Missing reset token" body="Request a new password reset link." />
      </div>
    );
  }

  // Say so up front when the link is already used or has run out, rather than after a password is typed.
  const [live] = await db
    .select({ id: passwordResets.id })
    .from(passwordResets)
    .where(and(eq(passwordResets.token, hashResetToken(searchParams.token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
    .limit(1);
  if (!live) {
    return (
      <div className="shell py-14 max-w-md">
        <h1 className="sr-only">Set a new password</h1>
        <EmptyState
          title="This link has expired"
          body="Reset links work for 30 minutes and once only. Request a new one."
          action={<Link href="/forgot-password" className="inline-flex min-h-[48px] items-center rounded-full bg-brand px-6 font-semibold text-bone">Request a new link</Link>}
        />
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
