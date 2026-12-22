import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import { getProfileRow } from "@/lib/queries/profile";
import { updateProfileAction, changePasswordAction } from "@/lib/profile-actions";
import { avatarSrc } from "@/lib/avatar";
import { Field, TextInput, Select, CheckRow } from "@/components/account/SettingsFields";
import { SettingsCard } from "@/components/account/SettingsCard";
import { SettingsNav } from "@/components/account/SettingsNav";
import { Alert } from "@/components/ui/Alert";
import { AvatarUploader } from "@/components/account/AvatarUploader";
import { BioField } from "@/components/account/BioField";
import { UnsavedBar } from "@/components/account/UnsavedBar";
import { PasswordField } from "@/components/account/PasswordField";
import { Icon, type IconName } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "Settings" };

const SECTIONS: { id: string; label: string; icon: IconName }[] = [
  { id: "profile", label: "Profile", icon: "user" },
  { id: "preferences", label: "Preferences", icon: "gear" },
  { id: "privacy", label: "Privacy", icon: "lock" },
  { id: "security", label: "Security", icon: "shield" }
];

export default async function SettingsPage({
  searchParams
}: {
  searchParams: { error?: string; success?: string };
}) {
  const user = await requireUser("/account/settings");
  const p = await getProfileRow(user.id);
  if (!p) redirect("/login");

  const saveButton = (
    <button
      type="submit"
      className="inline-flex min-h-[50px] max-w-full items-center justify-center rounded-full bg-brand px-8 py-2 text-[1.0625rem] font-medium text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] transition-colors duration-200 hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2"
    >
      Save Changes
    </button>
  );

  return (
    <div className="pb-6">
      <h1 className="[overflow-wrap:anywhere] font-display text-[clamp(1.9rem,1.3rem+2vw,2.6rem)] font-semibold leading-tight text-ink">Settings</h1>

      {searchParams.error && (
        <div className="mt-4 max-w-3xl" role="alert"><Alert tone="error">{searchParams.error}</Alert></div>
      )}
      {searchParams.success === "profile" && (
        <div className="mt-4 max-w-3xl" role="status"><Alert tone="success">Profile saved.</Alert></div>
      )}
      {searchParams.success === "password" && (
        <div className="mt-4 max-w-3xl" role="status"><Alert tone="success">Password updated. Your other devices were signed out.</Alert></div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-7">
        <SettingsNav items={SECTIONS} />

        <div className="min-w-0 space-y-5">
          <form action={updateProfileAction} className="space-y-5">
            <SettingsCard
              id="profile"
              title="Profile"
              icon={<Icon name="user" size={24} strokeWidth={1.7} />}
              helper="This is how you appear on your passport and, if you choose, on your public page."
            >
              <div className="space-y-5">
                <AvatarUploader currentSrc={avatarSrc(p)} name={p.displayName || p.name} />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="name">
                    <TextInput id="name" name="name" defaultValue={p.name} required maxLength={100} autoComplete="name" />
                  </Field>
                  <Field label="Display name" htmlFor="displayName" hint="Shown instead of your full name.">
                    <TextInput id="displayName" name="displayName" defaultValue={p.displayName ?? ""} maxLength={60} />
                  </Field>
                  <Field label="Handle" htmlFor="handle" hint="Your passport address: /u/handle. Lowercase letters, numbers, hyphens.">
                    <TextInput id="handle" name="handle" defaultValue={p.handle ?? ""} maxLength={30} autoCapitalize="none" spellCheck={false} />
                  </Field>
                  <Field label="Email" htmlFor="email-display" hint="Contact us to change the email on your account.">
                    <TextInput id="email-display" defaultValue={p.email} disabled />
                  </Field>
                </div>

                <Field label="My story" htmlFor="bio" hint="A line or two about you and why you wear Asili.">
                  <BioField defaultValue={p.bio ?? ""} />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Where you are" htmlFor="location" hint="For example Nairobi, Kenya.">
                    <TextInput id="location" name="location" defaultValue={p.location ?? ""} maxLength={80} autoComplete="address-level2" />
                  </Field>
                  <Field label="County" htmlFor="county">
                    <TextInput id="county" name="county" defaultValue={p.county ?? ""} maxLength={60} />
                  </Field>
                  <Field label="Phone" htmlFor="phone" hint="Kenyan numbers like 0712 345 678 become +254.">
                    <TextInput id="phone" name="phone" type="tel" defaultValue={p.phone ?? ""} autoComplete="tel" />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Field label="Instagram" htmlFor="socialInstagram">
                    <TextInput id="socialInstagram" name="socialInstagram" defaultValue={p.socialInstagram ?? ""} placeholder="username" autoCapitalize="none" />
                  </Field>
                  <Field label="X" htmlFor="socialX">
                    <TextInput id="socialX" name="socialX" defaultValue={p.socialX ?? ""} placeholder="username" autoCapitalize="none" />
                  </Field>
                  <Field label="TikTok" htmlFor="socialTikTok">
                    <TextInput id="socialTikTok" name="socialTikTok" defaultValue={p.socialTikTok ?? ""} placeholder="username" autoCapitalize="none" />
                  </Field>
                  <Field label="Website" htmlFor="socialWebsite">
                    <TextInput id="socialWebsite" name="socialWebsite" type="url" defaultValue={p.socialWebsite ?? ""} placeholder="https://" />
                  </Field>
                </div>

                <div>{saveButton}</div>
              </div>
            </SettingsCard>

            <SettingsCard
              id="preferences"
              title="Preferences"
              icon={<Icon name="gear" size={24} strokeWidth={1.7} />}
              helper="Choose how prices read and what we tell you about."
            >
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Language" htmlFor="preferredLanguage">
                    <Select id="preferredLanguage" name="preferredLanguage" defaultValue={p.preferredLanguage ?? "en"}>
                      <option value="en">English</option>
                      <option value="sw">Kiswahili</option>
                    </Select>
                  </Field>
                  <Field label="Currency" htmlFor="preferredCurrency" hint="Used for order totals in your account.">
                    <Select id="preferredCurrency" name="preferredCurrency" defaultValue={p.preferredCurrency ?? "USD"}>
                      <option value="USD">US dollars (USD)</option>
                      <option value="KES">Kenyan shillings (KES)</option>
                    </Select>
                  </Field>
                </div>
                <fieldset>
                  <legend className="mb-1 font-mono text-label uppercase tracking-wider text-stone">Notifications</legend>
                  <div className="sm:grid sm:grid-cols-2 sm:gap-x-8">
                    <CheckRow name="notifyOrderUpdates" label="Order updates" hint="Payment, shipping and delivery." checked={p.notifyOrderUpdates} />
                    <CheckRow name="notifyStories" label="Stories and the journal" hint="New stories from the artisans." checked={p.notifyStories} />
                    <CheckRow name="notifyCircle" label="Asili Circle" hint="Points, tiers and member offers." checked={p.notifyCircle} />
                    <CheckRow name="notifyEmail" label="By email" checked={p.notifyEmail} />
                    <CheckRow name="notifySms" label="By SMS" hint="Needs a phone number on your profile." checked={p.notifySms} />
                  </div>
                </fieldset>
              </div>
            </SettingsCard>

            <SettingsCard
              id="privacy"
              title="Privacy"
              icon={<Icon name="lock" size={24} strokeWidth={1.7} />}
              helper="Your public passport is off until you turn it on. Your email, phone and date of birth are never shown on it."
            >
              <fieldset>
                <legend className="sr-only">Public passport</legend>
                <CheckRow name="showPublicPassport" label="Show my public passport" hint={p.handle ? `Anyone with the link can see /u/${p.handle}.` : "Choose a handle first."} checked={p.showPublicPassport} />
                <CheckRow name="showBracelets" label="Show the bracelets I own" checked={p.showBracelets} />
                <CheckRow name="showLocation" label="Show where I am" checked={p.showLocation} />
              </fieldset>
              <div className="mt-5">{saveButton}</div>
            </SettingsCard>

            <UnsavedBar />
          </form>

          <SettingsCard
            id="security"
            title="Security"
            icon={<Icon name="shield" size={24} strokeWidth={1.7} />}
            helper="Use a password you do not use anywhere else."
          >
            <form action={changePasswordAction} className="max-w-md space-y-4">
              <PasswordField id="currentPassword" name="currentPassword" label="Current password" autoComplete="current-password" />
              <PasswordField id="newPassword" name="newPassword" label="New password" autoComplete="new-password" minLength={8} hint="At least 8 characters." checklist />
              <button
                type="submit"
                className="inline-flex min-h-[50px] max-w-full items-center justify-center rounded-full bg-brand px-8 py-2 text-[1.0625rem] font-medium text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] transition-colors duration-200 hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2"
              >
                Update password
              </button>
            </form>
          </SettingsCard>

          <p className="text-meta text-stone">
            Looking for your order history? <Link href="/account/orders" className="text-brand-deep underline underline-offset-4">Go to orders</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
