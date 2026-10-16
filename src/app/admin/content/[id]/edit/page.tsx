import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/admin/actor";
import { getContentEntry } from "@/lib/admin/content";
import { getCommunityOptions, getArtisanOptions } from "@/lib/queries/admin";
import { updateContentAction } from "@/lib/admin-actions/content";
import ContentForm from "@/components/admin/ContentForm";

export const metadata: Metadata = { title: "Admin · Edit entry" };

/**
 * Edit an entry.
 *
 * The address field is read-only once an entry has been published, and the form
 * is told so through `slugLocked` rather than the action deciding behind the
 * editor's back. A field that looks editable and then refuses on submit is
 * worse than one that is visibly fixed.
 */
export default async function EditContentPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { error?: string };
}) {
  await requirePermission("content.update", `/admin/content/${params.id}/edit`);
  const entry = await getContentEntry(params.id).catch(() => null);
  if (!entry) notFound();

  const [communities, artisans] = await Promise.all([getCommunityOptions(), getArtisanOptions()]);
  const wasEverPublic = entry.publishedAt !== null;

  return (
    <div className="max-w-3xl">
      <div className="border-b border-ink/15 pb-6">
        <Link
          href={`/admin/content/${entry.id}`}
          className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
        >
          &larr; {entry.title}
        </Link>
        <h1 className="mt-3 text-title-sm text-ink">Edit entry</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          {wasEverPublic
            ? "This entry is public. Saving changes updates it in place — the address stays the same."
            : "Not public yet, so the address can still be changed."}
        </p>
      </div>

      {searchParams.error ? (
        <p className="mt-6 border-l-2 border-danger pl-4 text-[0.9375rem] text-danger">
          {searchParams.error}
        </p>
      ) : null}

      <div className="mt-10">
        <ContentForm
          action={updateContentAction}
          options={{ communities, artisans, slugLocked: wasEverPublic }}
          submitLabel="Save changes"
          values={{
            id: entry.id,
            slug: entry.slug,
            kind: entry.kind,
            title: entry.title,
            summary: entry.summary,
            body: entry.body,
            author: entry.author,
            communityId: entry.communityId,
            artisanId: entry.artisanId,
            seoTitle: entry.seoTitle,
            seoDescription: entry.seoDescription,
            seoCanonical: entry.seoCanonical
          }}
        />
      </div>
    </div>
  );
}
