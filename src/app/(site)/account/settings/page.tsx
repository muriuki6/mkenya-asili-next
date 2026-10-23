import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/guard";
import { getProfileRow } from "@/lib/queries/profile";
import { updateProfileAction, changePasswordAction } from "@/lib/profile-actions";
import { avatarSrc } from "@/lib/avatar";
import { Field, TextInput, Select } from "@/components/ui/Field";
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

function Toggle({ name, label, hint, checked }: { name: string; label: string; hint?: string; checked: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border-b border-line py-3.5 last:border-b-0">
      <input type="checkbox" name={name} defaultChecked={checked} className="mt-1 h-4 w-4 flex-none accent-brand" />
      <span>
        <span className="block text-[0.9375rem] font-medium">{label}</span>
        {hint && <span className="block text-meta text-stone">{hint}</span>}
      </span>
    </label>
  );
}

function SectionHead({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div id={id} className="scroll-mt-28">
      <h2 id={`${id}-h`} className="font-display text-title-sm">{title}</h2>
      {children && <p className="mt-1 max-w-measure text-meta text-stone">{children}</p>}
    </div>
  );
}

export default async function SettingsPage({
  searchParams
}: {
  searchParams: { error?: string; success?: string };
}) {
  const user = await requireUser("/account/settings");
  const p = await getProfileRow(user.id);
  if (!p) redirect("/login");

  return (
    <div className="pb-24">
      <h1 className="font-display text-display-sm">Settings</h1>

      {searchParams.error && (
        <div className="mt-5 max-w-3xl" role="alert"><Alert tone="error">{searchParams.error}</Alert></div>
      )}
      {searchParams.success === "profile" && (
        <div className="mt-5 max-w-3xl" role="status"><Alert tone="success">Profile saved.</Alert></div>
      )}
      {searchParams.success === "password" && (
        <div className="mt-5 max-w-3xl" role="status"><Alert tone="success">Password updated.</Alert></div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[12rem_1fr]">
        <nav aria-label="Settings sections" className="-mx-4 overflow-x-auto px-4 lg:sticky lg:top-32 lg:mx-0 lg:self-start lg:overflow-visible lg:px-0">
          <ul className="flex gap-2 lg:flex-col lg:gap-1 lg:rounded-[14px] lg:border lg:border-line lg:bg-white lg:p-2">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex min-h-[44px] items-center gap-3 whitespace-nowrap rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-brand/50 hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 lg:rounded-[10px] lg:border-0 lg:bg-transparent lg:hover:bg-brand/5"
                >
                  <Icon name={s.icon} className="text-brand" />
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="max-w-3xl">
          <form action={updateProfileAction} className="space-y-8">
            <section aria-labelledby="profile-h" className="paper-card space-y-6 p-6 sm:p-8">
              <SectionHead id="profile" title="Profile">
                This is how you appear on your passport and, if you choose, on your public page.
              </SectionHead>

              <AvatarUploader currentSrc={avatarSrc(p)} name={p.displayName || p.name} />

              <div className="grid gap-5 sm:grid-cols-2">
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

              <div className="grid gap-5 sm:grid-cols-2">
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

              <div className="grid gap-5 sm:grid-cols-2">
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
            </section>

            <section aria-labelledby="preferences-h" className="paper-card space-y-6 p-6 sm:p-8">
              <SectionHead id="preferences" title="Preferences">
                Choose how prices read and what we tell you about.
              </SectionHead>
              <div className="grid gap-5 sm:grid-cols-2">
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
                <Toggle name="notifyOrderUpdates" label="Order updates" hint="Payment, shipping and delivery." checked={p.notifyOrderUpdates} />
                <Toggle name="notifyStories" label="Stories and the journal" hint="New stories from the artisans." checked={p.notifyStories} />
                <Toggle name="notifyCircle" label="Asili Circle" hint="Points, tiers and member offers." checked={p.notifyCircle} />
                <Toggle name="notifyEmail" label="By email" checked={p.notifyEmail} />
                <Toggle name="notifySms" label="By SMS" hint="Needs a phone number on your profile." checked={p.notifySms} />
              </fieldset>
            </section>

            <section aria-labelledby="privacy-h" className="paper-card space-y-4 p-6 sm:p-8">
              <SectionHead id="privacy" title="Privacy">
                Your public passport is off until you turn it on. Your email, phone and date of birth are never shown on it.
              </SectionHead>
              <fieldset>
                <legend className="sr-only">Public passport</legend>
                <Toggle name="showPublicPassport" label="Show my public passport" hint={p.handle ? `Anyone with the link can see /u/${p.handle}.` : "Choose a handle first."} checked={p.showPublicPassport} />
                <Toggle name="showBracelets" label="Show the bracelets I own" checked={p.showBracelets} />
                <Toggle name="showLocation" label="Show where I am" checked={p.showLocation} />
              </fieldset>
            </section>

            <UnsavedBar />
          </form>

          <section aria-labelledby="security-h" className="paper-card mt-10 space-y-6 p-6 sm:p-8">
            <SectionHead id="security" title="Security">
              Use a password you do not use anywhere else.
            </SectionHead>
            <form action={changePasswordAction} className="max-w-md space-y-5">
              <PasswordField id="currentPassword" name="currentPassword" label="Current password" autoComplete="current-password" />
              <PasswordField id="newPassword" name="newPassword" label="New password" autoComplete="new-password" minLength={8} hint="At least 8 characters." checklist />
              <button type="submit" className="min-h-[46px] rounded-[10px] bg-brand px-6 text-sm font-medium text-white transition-colors hover:bg-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-2">
                Update password
              </button>
            </form>
          </section>

          <p className="mt-14 text-meta text-stone">
            Looking for your order history? <Link href="/account/orders" className="text-brand-deep underline underline-offset-4">Go to orders</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
