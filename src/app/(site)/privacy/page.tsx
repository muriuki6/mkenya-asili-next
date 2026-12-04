import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { LegalSection, LegalIconList } from "@/components/legal/LegalSection";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What personal information Mkenya Asili collects, why, who can see it, and the controls you have over it."
};

export default function PrivacyPage() {
  return (
    <LegalPage art="privacy" eyebrow="Your information" title={<>Privacy <span className="text-brand">Policy</span></>} lede="What we collect, why we collect it, who can see it, and what you can change. It describes what this website actually does today.">
      <LegalSection icon="folder" title="What we collect">
        <LegalIconList icons={["user", "doc", "box", "pulse", "clipboard", "server"]}>
          <div><strong>Account details</strong> you give us when you register: your name, email address and a password. We store a one-way hash of your password, never the password itself.</div>
          <div><strong>Profile details you choose to add</strong>: a photo, display name, handle, short bio, phone number, location, date of birth, gender, pronouns, preferred language and currency, and links to your own social profiles. All are optional.</div>
          <div><strong>Orders and delivery</strong>: the pieces you order, the delivery name and address you enter, and the order&rsquo;s status.</div>
          <div><strong>Activity you create on the site</strong>: items in your cart and wishlist, pieces you recently viewed, reviews you write, community membership and the consent you record, and notifications sent to you.</div>
          <div><strong>Applications</strong>: if you apply to become an artisan, the information you put in the application.</div>
          <div><strong>Technical records</strong>: when administrators act on the platform, the audit log records the time, account and, where available, IP address and browser type of that action.</div>
        </LegalIconList>
      </LegalSection>
      <LegalSection icon="cog" title="How we use it">
        <ul>
          <li>To run your account, keep you signed in, process and show your orders, and send the notifications you have not switched off.</li>
          <li>To show your public passport, handle and chosen details, only as far as the visibility settings in your account allow.</li>
          <li>To keep the platform secure, prevent misuse and keep an accountable record of administrative actions.</li>
          <li>To produce anonymous, aggregate figures such as the published impact ledger, which does not identify buyers.</li>
        </ul>
        <p>We do not sell your personal information.</p>
      </LegalSection>
      <LegalSection icon="eye" title="What other people can see">
        <p>Your profile, passport collection and location are private unless you switch them on in your account settings. Staff with an administrator role can see account and order details to the extent their role requires. Reviews you publish appear under the name you use on the site.</p>
      </LegalSection>
      <LegalSection icon="cookie" title="Cookies and similar storage">
        <p>We use a sign-in cookie and a cart cookie that the site cannot work without, and we remember your cookie choice in your browser. Optional analytics run only if the site has them configured and you accept them. Details are in the <Link href="/cookies">cookie policy</Link>.</p>
      </LegalSection>
      <LegalSection icon="card" title="Service providers">
        <p>Where we use a provider to process payments, send email or measure usage, it receives only what it needs for that task. Payment card details are handled by the payment provider and are not stored on this website.</p>
      </LegalSection>
      <LegalSection icon="sliders" title="Your choices">
        <ul>
          <li>Edit or remove most of your profile information, your photo and your notification and visibility settings in <Link href="/account/settings">account settings</Link>.</li>
          <li>Ask us to correct, export or delete your information, or to close your account, using the contact details below. Some records, such as orders, may have to be kept for accounting and legal reasons.</li>
          <li>Kenya&rsquo;s Data Protection Act, 2019 gives you rights over your personal data, including access and correction, and the right to complain to the Office of the Data Protection Commissioner.</li>
        </ul>
      </LegalSection>
      <LegalSection icon="refresh" title="Changes">
        <p>If this policy changes, the date at the top changes with it.</p>
      </LegalSection>
    </LegalPage>
  );
}
