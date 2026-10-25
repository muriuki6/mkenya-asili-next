import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

// Read the site URL at request time, not frozen at build time.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private or transactional areas: nothing here belongs in a search index.
        disallow: ["/admin", "/api/", "/account", "/artisan", "/checkout", "/cart", "/login", "/register", "/forgot-password", "/reset-password"]
      }
    ],
    sitemap: `${getSiteUrl()}/sitemap.xml`
  };
}
