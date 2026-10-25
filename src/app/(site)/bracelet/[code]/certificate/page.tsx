import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Certificate", robots: { index: false } };

/** The certificate lives at /story/CODE/certificate; this address stays valid for older links. */
export default function BraceletCertificateRedirect({ params }: { params: { code: string } }) {
  redirect(`/story/${encodeURIComponent(params.code)}/certificate`);
}
