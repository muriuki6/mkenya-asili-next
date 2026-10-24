import type { Metadata } from "next";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";
import { db } from "@/db/client";
import { notifications as notificationsTable } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { fontVariables } from "@/lib/fonts";
import { getSettings } from "@/lib/settings";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import { SiteBackdrop } from "@/components/layout/SiteBackdrop";
import { MainFrame } from "@/components/layout/MainFrame";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { Analytics } from "@/components/consent/Analytics";
import { ANALYTICS, hasOptionalScripts } from "@/lib/site";

const baseMetadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Mkenya Asili — Kenyan Craft, Provenance & Community Impact",
    template: "%s · Mkenya Asili"
  },
  description:
    "One-off Kenyan bracelets, each with a digital passport: the community it came from, the maker it documents, and the ledger showing where the money lands.",
  openGraph: {
    type: "website",
    siteName: "Mkenya Asili",
    title: "Mkenya Asili — Kenyan Craft, Provenance & Community Impact",
    description:
      "One-off Kenyan bracelets, each with a digital passport and a published impact ledger.",
    locale: "en_KE"
  },
  twitter: {
    card: "summary_large_image",
    title: "Mkenya Asili — Kenyan Craft, Provenance & Community Impact",
    description:
      "One-off Kenyan bracelets, each with a digital passport and a published impact ledger."
  },
  robots: { index: true, follow: true }
};

/** Admin-set default title and description (Settings > Search and sharing) replace the built-in ones when present. */
export async function generateMetadata(): Promise<Metadata> {
  try {
    const st = await getSettings();
    const title = st["seo.title"];
    const description = st["seo.description"];
    if (!title && !description) return baseMetadata;
    return {
      ...baseMetadata,
      ...(title ? { title: { default: title, template: "%s · " + (st["business.name"] || "Mkenya Asili") } } : {}),
      ...(description ? { description } : {}),
      openGraph: { ...baseMetadata.openGraph, ...(title ? { title } : {}), ...(description ? { description } : {}) },
      twitter: { ...baseMetadata.twitter, ...(title ? { title } : {}), ...(description ? { description } : {}) }
    };
  } catch {
    return baseMetadata;
  }
}

export const viewport = {
  themeColor: "#F7F3EA", // Warm Ivory — the token, verbatim
  colorScheme: "light"
};

/**
 * The public site's own root layout.
 *
 * This lives in the `(site)` route group rather than at the app root, which is
 * what lets `/admin` have a completely different shell — no public header, no
 * public footer, its own sidebar and its own scroll behaviour — while sharing
 * the same fonts, palette and type system. A route group changes nothing about
 * the URLs: `/shop` here is `/shop` everywhere.
 *
 * The session work lives here rather than in the app root so the admin area does
 * not pay for a cart count and a notification query it will never use.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  let user: CurrentUser | null = null;
  try {
    user = await getCurrentUser();
  } catch (error) {
    console.error("[site-layout] Could not load the current session; rendering as signed out.", error);
  }

  let cartCount = 0;
  try {
    cartCount = await getCartCount();
  } catch (error) {
    console.error("[site-layout] Could not load the cart count; omitting it from the header.", error);
  }

  let promo: { text: string; href?: string } | null = null;
  try {
    const st = await getSettings();
    if (st["promo.text"]) promo = { text: st["promo.text"], href: st["promo.href"] };
  } catch (error) {
    console.error("[site-layout] Could not load settings.", error);
  }

  let unreadCount = 0;
  if (user) {
    const rows = await db
      .select({ id: notificationsTable.id })
      .from(notificationsTable)
      .where(and(eq(notificationsTable.userId, user.id), eq(notificationsTable.isRead, false)));
    unreadCount = rows.length;
  }

  return (
    <>
      <a
        href="#main"
        className="sr-only-focusable fixed left-4 top-4 z-[100] rounded-[3px] bg-ink px-4 py-2.5 text-[0.875rem] text-bone"
      >
        Skip to content
      </a>

      <SiteBackdrop />
      <AnnouncementBar promo={promo} />
      <SiteHeader user={user} cartCount={cartCount} unreadCount={unreadCount} />
      <MainFrame>{children}</MainFrame>
      <SiteFooter />
      <ConsentBanner enabled={hasOptionalScripts} />
      <Analytics gaId={ANALYTICS.gaId} plausibleDomain={ANALYTICS.plausibleDomain} />
    </>
  );
}
