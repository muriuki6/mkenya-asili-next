import type { Metadata } from "next";
import Link from "next/link";
import { registerAction } from "@/lib/auth-actions";
import { Field, TextInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage({
  searchParams
}: {
  searchParams: { error?: string; next?: string };
}) {
  return (
    <div className="shell py-14 max-w-md">
      <h1 className="text-3xl font-bold">Create an account</h1>
      <p className="mt-1 text-stone text-sm">
        Already have one?{" "}
        <Link href={`/login${searchParams.next ? `?next=${searchParams.next}` : ""}`} className="text-brand font-semibold">
          Sign in
        </Link>
      </p>

      {searchParams.error && (
        <div className="mt-5"><Alert tone="error">{searchParams.error}</Alert></div>
      )}

      <form action={registerAction} className="mt-6 space-y-5">
        <input type="hidden" name="next" value={searchParams.next ?? "/account"} />
        <Field label="Full name" htmlFor="name">
          <TextInput id="name" name="name" required autoComplete="name" />
        </Field>
        <Field label="Email" htmlFor="email">
          <TextInput id="email" name="email" type="email" required autoComplete="email" />
        </Field>
        <Field label="Password" htmlFor="password" hint="At least 8 characters.">
          <TextInput id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
        </Field>
        <button type="submit" className="w-full min-h-[48px] rounded-full bg-brand text-bone font-semibold">
          Create account
        </button>
      </form>
    </div>
  );
}
