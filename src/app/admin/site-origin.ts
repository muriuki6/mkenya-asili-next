import { headers } from "next/headers";
import { SITE_URL } from "@/lib/site";

/** Resolve the public origin for links shown in the current admin request. */
export function getRequestSiteOrigin() {
  const requestHeaders = headers();
  const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"))
    ?.split(",")[0]
    ?.trim();

  if (!host) return SITE_URL;

  const forwardedProtocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProtocol || (/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host) ? "http" : "https");
  return `${protocol.replace(/:$/, "")}://${host}`.replace(/\/$/, "");
}
