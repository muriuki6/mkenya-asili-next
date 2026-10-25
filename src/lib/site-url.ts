import "server-only";
import { headers } from "next/headers";
import { resolveSiteUrl, type SiteUrlSource } from "@/lib/site";

export function getSiteUrlInfo(): { url: string; source: SiteUrlSource } {
  const requestHeaders = headers();
  return resolveSiteUrl({ env: process.env, headers: (name) => requestHeaders.get(name) });
}

export function getSiteUrl(): string {
  return getSiteUrlInfo().url;
}

export function getSiteHost(): string {
  return getSiteUrl().replace(/^https?:\/\//, "");
}

