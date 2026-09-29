import "./globals.css";
import { fontVariables } from "@/lib/fonts";

/**
 * The only shared layout: `<html>`, `<body>`, the fonts, the stylesheet.
 *
 * Everything else is route-group specific. `(site)` supplies the public header
 * and footer; `admin` supplies its own sidebar shell. Keeping this file free of
 * chrome is what makes the two surfaces genuinely independent — the admin area
 * does not render a visitor's header, and the public pages do not pay for the
 * admin's session or role lookups.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-KE" className={fontVariables}>
      <body className="min-h-screen bg-bone font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
