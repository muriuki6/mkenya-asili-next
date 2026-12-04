import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { LegalSection } from "@/components/legal/LegalSection";
import { CookieSettingsButton } from "@/components/consent/ConsentBanner";
import { ANALYTICS, hasOptionalScripts } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cookie policy",
  description: "The cookies and browser storage Mkenya Asili uses, which are essential, and how to change your choice."
};

export default function CookiesPage() {
  return (
    <LegalPage eyebrow="Your choices" title="Cookie policy" lede="The small files and browser storage this website uses, and what your choice controls.">
      <LegalSection icon="shield" title="Essential (always on)">
        <p>These make the site work and cannot be switched off here:</p>
        <ul>
          <li><strong>Sign-in cookie</strong>: keeps you signed in. Not readable by scripts on the page and removed when you sign out or it expires (up to 30 days).</li>
          <li><strong>Cart cookie</strong>: remembers the pieces in your cart.</li>
          <li><strong>Your cookie choice</strong>: stored in your browser so we do not keep asking.</li>
        </ul>
      </LegalSection>
      <LegalSection icon="pulse" title="Analytics (optional)">
        {hasOptionalScripts ? (
          <p>
            If you accept, we load {ANALYTICS.gaId ? "Google Analytics" : ""}{ANALYTICS.gaId && ANALYTICS.plausibleDomain ? " and " : ""}{ANALYTICS.plausibleDomain ? "Plausible Analytics" : ""} to count visits and see which pages are used. Nothing from analytics is loaded unless you accept, and you can withdraw below at any time.
          </p>
        ) : (
          <p>This website does not currently load any analytics, advertising or tracking scripts, so there is nothing optional to accept. If that changes, we will ask first and update this page.</p>
        )}
      </LegalSection>
      <LegalSection icon="sliders" title="Change your choice">
        <p><CookieSettingsButton /></p>
      </LegalSection>
    </LegalPage>
  );
}
