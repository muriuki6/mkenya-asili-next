/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // Native Node addons must be loaded by Node, not bundled into a server chunk.
  experimental: {
    serverComponentsExternalPackages: ["better-sqlite3"]
  }
};
export default nextConfig;
