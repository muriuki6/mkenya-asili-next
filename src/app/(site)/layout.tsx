import type { Metadata } from "next";
import { getCurrentUser, type CurrentUser } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";
import { db } from "@/db/client";
import { notifications as notificationsTable } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { fontVariables } from "@/lib/fonts";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import { SiteBackdrop } from "@/components/layout/SiteBackdrop";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { MainFrame } from "@/components/layout/MainFrame";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { Analytics } from "@/components/consent/Analytics";
import { ANALYTICS, hasOptionalScripts, staticSiteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(staticSiteUrl()),
  title: {
    default: "Mkenya Asili — Discover Kenya's Culture & Heritage",
    template: "%s · Mkenya Asili"
  },
  description: "Explore Kenya's cultural heritage through handmade crafts, artisan stories, traditional creativity and local communities. Discover the people and traditions behind every creation.",
  openGraph: {
    type: "website",
    siteName: "Mkenya Asili",
    title: "Mkenya Asili — Discover Kenya's Culture & Heritage",
    description: "Explore Kenya's cultural heritage through handmade crafts, artisan stories, traditional creativity and local communities. Discover the people and traditions behind every creation.",
    images: [{ url: "/img/feat-beadwork-set.webp", width: 1536, height: 1024, alt: "Handmade Kenyan beadwork set in the savannah" }],
    locale: "en_KE"
  },
  twitter: {
    card: "summary_large_image",
    title: "Mkenya Asili — Discover Kenya's Culture & Heritage",
    description: "Explore Kenya's cultural heritage through handmade crafts, artisan stories, traditional creativity and local communities. Discover the people and traditions behind every creation.",
    images: ["/img/feat-beadwork-set.webp"]
  },
  robots: { index: true, follow: true }
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#FFFFFF", // the page ground is white now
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
/**
 * Reading the cookies makes a route dynamic by throwing a signal Next.js expects to
 * see. Swallowing it with the rest of the errors worked, but printed a long error for
 * every page at build time. Let that one signal through; keep handling real failures.
 */
function rethrowIfDynamic(error: unknown): void {
  if ((error as { digest?: string } | null)?.digest === "DYNAMIC_SERVER_USAGE") throw error;
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  let user: CurrentUser | null = null;
  try {
    user = await getCurrentUser();
  } catch (error) {
    rethrowIfDynamic(error);
    console.error("[site-layout] Could not load the current session; rendering as signed out.", error);
  }

  let cartCount = 0;
  try {
    cartCount = await getCartCount();
  } catch (error) {
    rethrowIfDynamic(error);
    console.error("[site-layout] Could not load the cart count; omitting it from the header.", error);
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
      <SiteHeader user={user} cartCount={cartCount} unreadCount={unreadCount} />
      <MainFrame>{children}</MainFrame>
      <SiteFooter />
      <MobileTabBar unreadCount={unreadCount} />
      <ConsentBanner enabled={hasOptionalScripts} />
      <Analytics gaId={ANALYTICS.gaId} plausibleDomain={ANALYTICS.plausibleDomain} />
    </>
  );
}
