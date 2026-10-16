import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/actor";
import { getCommunityOptions, getArtisanOptions } from "@/lib/queries/admin";
import { createContentAction } from "@/lib/admin-actions/content";
import ContentForm from "@/components/admin/ContentForm";

export const metadata: Metadata = { title: "Admin · New entry" };

/**
 * Create a draft.
 *
 * There is no status control on this form, and that is the point: the entry is
 * created as a draft and publishing is a separate action on its own screen,
 * behind its own permission. A "publish" checkbox here would let
 * `content.update` put something in front of the public, which is the exact
 * thing separating those two permissions prevents.
 */
export default async function NewContentPage({
  searchParams
}: {
  searchParams: { error?: string };
}) {
  await requirePermission("content.create", "/admin/content/new");
  const [communities, artisans] = await Promise.all([getCommunityOptions(), getArtisanOptions()]);

  return (
    <div className="max-w-3xl">
      <div className="border-b border-ink/15 pb-6">
        <Link
          href="/admin/content"
          className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
        >
          &larr; Content
        </Link>
        <h1 className="mt-3 text-title-sm text-ink">New entry</h1>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          Saved as a draft. Nobody outside the console can see it until it is published.
        </p>
      </div>

      {searchParams.error ? (
        <p className="mt-6 border-l-2 border-danger pl-4 text-[0.9375rem] text-danger">
          {searchParams.error}
        </p>
      ) : null}

      <div className="mt-10">
        <ContentForm
          action={createContentAction}
          options={{ communities, artisans }}
          submitLabel="Save draft"
          values={{ kind: "STORY", title: "", summary: "", body: "", author: "" }}
        />
      </div>
    </div>
  );
}
