import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Passport", robots: { index: false } };

/**
 * The passport lives with the rest of the bracelet's story, at
 * /story/CODE/passport. This address stays valid for links already shared,
 * printed or bookmarked.
 */
export default function BraceletPassportRedirect({ params }: { params: { code: string } }) {
  redirect(`/story/${encodeURIComponent(params.code)}/passport`);
}
