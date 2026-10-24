import type { Metadata } from "next";
import { getPassportView } from "@/lib/queries/passport-view";

/**
 * Metadata for a story page. Only public design facts go in: no owner,
 * no price paid, no order. An unknown code gets a neutral, unindexed title.
 */
export async function passportMetadata(code: string, section?: string): Promise<Metadata> {
  const view = await getPassportView(code);
  if (!view) return { title: "Passport not found", robots: { index: false, follow: false } };
  const { bracelet, images, content } = view;
  const name = content?.itemName || bracelet.design.name;
  const title = `${name}${section ? ` — ${section}` : ""} · Mkenya Asili`;
  const description = `${content?.tagline || name}, hand-beaded by ${content?.artisanName || bracelet.artisan.name} in ${bracelet.community.name}, ${bracelet.community.county}, Kenya. Edition ${bracelet.editionNumber} of ${bracelet.editionSize}.`;
  const image = images[0] ? [{ url: `/api/product-image/${images[0].id}` }] : undefined;
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { title, description, type: "website", images: image },
    twitter: { card: image ? "summary_large_image" : "summary", title, description }
  };
}
