/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // Product photographs are resized in the browser to well under 1 MB, then
  // sent to a server action as text. The default 1 MB cap is too tight for that.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  poweredByHeader: false,
  // Baseline hardening. A Content-Security-Policy is deliberately not set here:
  // Next's inline scripts and any consented analytics need a nonce-based policy
  // designed and tested against the live site, and a wrong CSP breaks pages.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }
        ]
      },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] }
    ];
  }
};
export default nextConfig;
