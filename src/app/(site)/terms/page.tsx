import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "The terms for using the Mkenya Asili website, creating an account and ordering pieces."
};

export default function TermsPage() {
  return (
    <LegalPage eyebrow="Using the site" title="Terms and conditions" lede="The basic terms for browsing, creating an account and ordering from Mkenya Asili.">
      <section>
        <h2>The pieces</h2>
        <p>Each piece is individually made and listed once. A listing describes the design, the maker and the community as recorded in our own documentation. Colours can look different on different screens, and handmade work varies slightly from photographs. A piece is reserved for you when it is in your cart, and is yours once an order for it is accepted.</p>
      </section>
      <section>
        <h2>Prices and orders</h2>
        <p>Prices are shown in US dollars and Kenyan shillings; the shilling figure is converted at the rate the site displays at that time. An order is accepted when you complete checkout and see its confirmation in your account. We may cancel an order if a piece turns out to be unavailable or the order cannot be completed, and will tell you if we do.</p>
      </section>
      <section>
        <h2>Your account</h2>
        <p>You are responsible for keeping your password private and for what happens under your account. Give accurate information, and tell us if you think someone else has used your account. We may suspend or close an account that is used to break these terms or to harm others.</p>
      </section>
      <section>
        <h2>What you post</h2>
        <p>Reviews and other content you submit must be your own, truthful and lawful. You keep ownership of it; you allow us to display it on the site while it is published. We may remove content that breaks these terms or that is reported and found to be harmful.</p>
      </section>
      <section>
        <h2>Our content</h2>
        <p>The text, design and records on this site belong to Mkenya Asili. Photographs are credited on the <Link href="/credits">credits page</Link>, with their licences, and keep those licences. Please do not copy site content for commercial use without asking.</p>
      </section>
      <section>
        <h2>Cultural respect</h2>
        <p>The designs and patterns we document belong to living traditions. Please do not present our records or photographs of makers and communities in a misleading way.</p>
      </section>
      <section>
        <h2>Availability and liability</h2>
        <p>We work to keep the site available and accurate but cannot promise it will always be uninterrupted or error-free. Nothing in these terms limits any rights you have under Kenyan consumer protection law that cannot lawfully be limited.</p>
      </section>
      <section>
        <h2>Privacy and cookies</h2>
        <p>How we handle your information is described in the <Link href="/privacy">privacy policy</Link> and the <Link href="/cookies">cookie policy</Link>.</p>
      </section>
      <section>
        <h2>Governing law and changes</h2>
        <p>These terms are governed by the laws of Kenya. If they change, the date at the top changes with them, and continued use after a change means you accept it.</p>
      </section>
    </LegalPage>
  );
}
