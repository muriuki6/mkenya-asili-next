import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mkenya Asili",
    short_name: "Mkenya Asili",
    description: "One-off Kenyan beadwork, each piece with a digital passport and a published impact ledger.",
    start_url: "/",
    display: "standalone",
    background_color: "#FBF7F2",
    theme_color: "#F7F3EA",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" }
    ]
  };
}
