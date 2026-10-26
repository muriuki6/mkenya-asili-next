import { headers } from "next/headers";
import { siteUrlFromHeaders, staticSiteUrl } from "@/lib/site";

/** Resolve the public origin for links shown in the current admin request. */
export function getRequestSiteOrigin() {
  const requestHeaders = headers();
  return siteUrlFromHeaders((name) => requestHeaders.get(name)) ?? staticSiteUrl();
}
