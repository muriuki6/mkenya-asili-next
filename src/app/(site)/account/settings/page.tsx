import type { Metadata } from "next";
import { requireUser } from "@/lib/guard";
import { updateProfileAction, changePasswordAction } from "@/lib/profile-actions";
import { Field, TextInput } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({
  searchParams
}: {
  searchParams: { error?: string; success?: string };
}) {
  const user = await requireUser("/account/settings");

  return (
    <div className="max-w-md">
      <h1 className="text-3xl font-bold">Settings</h1>

      {searchParams.error && (
        <div className="mt-5"><Alert tone="error">{searchParams.error}</Alert></div>
      )}
      {searchParams.success === "profile" && (
        <div className="mt-5"><Alert tone="success">Your profile has been updated.</Alert></div>
      )}
      {searchParams.success === "password" && (
        <div className="mt-5"><Alert tone="success">Your password has been changed.</Alert></div>
      )}

      <section className="mt-8">
        <h2 className="font-display text-xl">Profile</h2>
        <form action={updateProfileAction} className="mt-4 space-y-4">
          <Field label="Full name" htmlFor="name">
            <TextInput id="name" name="name" defaultValue={user.name} required />
          </Field>
          <Field label="Email" htmlFor="email-display" hint="Contact us to change the email on your account.">
            <TextInput id="email-display" defaultValue={user.email} disabled />
          </Field>
          <button type="submit" className="min-h-[44px] px-5 rounded-full bg-brand text-bone text-sm font-semibold">
            Save profile
          </button>
        </form>
      </section>

      <section className="mt-10 pt-8 border-t border-ink/15">
        <h2 className="font-display text-xl">Change password</h2>
        <form action={changePasswordAction} className="mt-4 space-y-4">
          <Field label="Current password" htmlFor="currentPassword">
            <TextInput id="currentPassword" name="currentPassword" type="password" required autoComplete="current-password" />
          </Field>
          <Field label="New password" htmlFor="newPassword" hint="At least 8 characters.">
            <TextInput id="newPassword" name="newPassword" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
          <button type="submit" className="min-h-[44px] px-5 rounded-full bg-brand text-bone text-sm font-semibold">
            Update password
          </button>
        </form>
      </section>
    </div>
  );
}
