import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission, actorCan } from "@/lib/admin/actor";
import { getContentEntry, listContentMedia, CONTENT_KINDS } from "@/lib/admin/content";
import { Chip } from "@/components/ui/SectionHeader";
import { formatDate } from "@/lib/money";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { ContentMediaPanel } from "@/components/admin/ContentMediaPanel";
import { deleteContentAction, setContentStatusAction } from "@/lib/admin-actions/content";

export const metadata: Metadata = { title: "Admin · Entry" };

const STATUS_TONE = {
  DRAFT: "neutral",
  IN_REVIEW: "ink",
  SCHEDULED: "inv",
  PUBLISHED: "brand",
  ARCHIVED: "danger"
} as const;

/**
 * One entry: what it says, where it is, and the decisions available on it.
 *
 * The transition buttons are drawn from the lifecycle, not from a list of all
 * five statuses. That is not cosmetic — a published entry is archived rather
 * than moved back to draft, because "draft" describes something never public
 * and this has already been public. Offering every status in a `<select>` would
 * invite exactly that confusion.
 */
export default async function ContentEntryPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams: { notice?: string; error?: string };
}) {
  const actor = await requirePermission("content.view", `/admin/content/${params.id}`);
  const entry = await getContentEntry(params.id).catch(() => null);
  if (!entry) notFound();

  // Read alongside the entry rather than on demand: the panel needs the whole
  // set to draw the cover and the gallery, and two round trips to the same row
  // would be two chances for the two halves to disagree.
  const media = await listContentMedia(params.id);

  const canUpdate = actorCan(actor, "content.update");
  const canPublish = actorCan(actor, "content.publish");
  const canDelete = actorCan(actor, "content.delete");

  const isLive = entry.status === "PUBLISHED";
  const wasEverPublic = entry.publishedAt !== null;
  const kindLabel = CONTENT_KINDS.find((k) => k.key === entry.kind)?.label ?? entry.kind;

  return (
    <div className="max-w-3xl">
      <div className="border-b border-ink/15 pb-6">
        <Link
          href="/admin/content"
          className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
        >
          &larr; Content
        </Link>
        <h1 className="mt-3 text-title-sm text-ink">{entry.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Chip tone={STATUS_TONE[entry.status] ?? "neutral"}>
            {entry.status.toLowerCase().replace(/_/g, " ")}
          </Chip>
          <Chip tone="neutral">{kindLabel}</Chip>
          {isLive ? (
            <Link
              href={`/journal/${entry.slug}`}
              className="text-xs font-semibold text-brand underline underline-offset-4"
            >
              View the public page
            </Link>
          ) : null}
        </div>
        <p className="mt-3 font-mono text-label uppercase tracking-wider text-stone">
          /{entry.slug} &middot; credited to {entry.author}
        </p>
      </div>

      {searchParams.notice || searchParams.error ? (
        <p
          className={`mt-6 border-l-2 pl-4 text-[0.9375rem] ${
            searchParams.error ? "border-danger text-danger" : "border-brand text-brand"
          }`}
        >
          {searchParams.error ?? searchParams.notice}
        </p>
      ) : null}

      {/* Everything standing between this entry and publication, listed at once
          so it can be fixed in one pass rather than one error at a time. */}
      {entry.blockers.length > 0 && !isLive ? (
        <div className="mt-8 border-l-2 border-brand bg-bone-dim/40 py-4 pl-4">
          <p className="font-mono text-label uppercase tracking-wider text-brand-deep">
            Before this can be published
          </p>
          <ul className="mt-2 list-inside list-disc text-[0.9375rem] leading-relaxed text-stone">
            {entry.blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="mt-10">
        <h2 className="font-mono text-label uppercase tracking-wider text-stone">Standfirst</h2>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink">{entry.summary}</p>

        <h2 className="mt-8 font-mono text-label uppercase tracking-wider text-stone">Body</h2>
        <div className="mt-2 space-y-4 text-[0.9375rem] leading-relaxed text-ink">
          {entry.body.split(/\n{2,}/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </section>

      <ContentMediaPanel
        entryId={entry.id}
        status={entry.status}
        media={media.map((m) => ({
          id: m.id,
          url: m.url,
          alt: m.alt,
          caption: m.caption,
          role: m.role
        }))}
        canUpdate={canUpdate}
        canPublish={canPublish}
      />

      <section className="mt-12 border-t border-ink/15 pt-8">
        <h2 className="font-mono text-label uppercase tracking-wider text-stone">Publication</h2>
        <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
          {wasEverPublic
            ? `First published ${formatDate(entry.publishedAt!)}. Archiving takes it off the public site but keeps the address, so links and search results keep working.`
            : "Not public yet. Publishing puts it on the public site immediately."}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {canUpdate ? (
            <Link
              href={`/admin/content/${entry.id}/edit`}
              className="rounded-[3px] border border-ink/25 px-4 py-2 font-mono text-label uppercase tracking-wider text-ink transition-colors hover:border-ink/50"
            >
              Edit
            </Link>
          ) : null}

          {canUpdate && !wasEverPublic ? (
            <form action={setContentStatusAction}>
              <input type="hidden" name="id" value={entry.id} />
              <input type="hidden" name="status" value="IN_REVIEW" />
              <button
                type="submit"
                className="rounded-[3px] border border-ink/25 px-4 py-2 font-mono text-label uppercase tracking-wider text-ink transition-colors hover:border-ink/50"
              >
                Mark in review
              </button>
            </form>
          ) : null}

          {canPublish && !isLive ? (
            <form action={setContentStatusAction}>
              <input type="hidden" name="id" value={entry.id} />
              <input type="hidden" name="status" value="PUBLISHED" />
              <ConfirmSubmitButton
                confirmText={`Publish "${entry.title}"? It becomes visible to the public immediately.`}
                className="rounded-[3px] bg-brand px-4 py-2 font-mono text-label uppercase tracking-wider text-bone transition-opacity hover:opacity-90"
              >
                Publish now
              </ConfirmSubmitButton>
            </form>
          ) : null}

          {canPublish && isLive ? (
            <form action={setContentStatusAction}>
              <input type="hidden" name="id" value={entry.id} />
              <input type="hidden" name="status" value="ARCHIVED" />
              <ConfirmSubmitButton
                confirmText={`Archive "${entry.title}"? It comes off the public site but the address keeps working.`}
                className="rounded-[3px] border border-ink/25 px-4 py-2 font-mono text-label uppercase tracking-wider text-ink transition-colors hover:border-ink/50"
              >
                Archive
              </ConfirmSubmitButton>
            </form>
          ) : null}

          {canPublish && !isLive && !wasEverPublic ? (
            <form action={setContentStatusAction} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={entry.id} />
              <input type="hidden" name="status" value="SCHEDULED" />
              <label htmlFor="scheduledFor" className="sr-only">
                Publish at
              </label>
              <input
                id="scheduledFor"
                name="scheduledFor"
                type="datetime-local"
                className="min-h-[40px] rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-[0.9375rem] text-ink focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[40px] rounded-[3px] border border-ink/25 px-4 font-mono text-label uppercase tracking-wider text-ink transition-colors hover:border-ink/50"
              >
                Schedule
              </button>
            </form>
          ) : null}
        </div>

        {!canPublish ? (
          <p className="mt-5 max-w-prose text-meta leading-relaxed text-stone">
            You can edit this entry but not publish it. Publication is a separate permission, so a
            role that can rewrite a draft cannot also put it in front of customers.
          </p>
        ) : null}
      </section>

      {canDelete ? (
        <section className="mt-12 border-t border-ink/15 pt-8">
          <h2 className="font-mono text-label uppercase tracking-wider text-stone">Delete</h2>
          <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
            {wasEverPublic
              ? "This has been published, so it cannot be deleted — archive it instead. Anything already linked to this address would otherwise become a dead link."
              : "Removes the draft. It has never been public, so nothing points at it."}
          </p>
          {!wasEverPublic ? (
            <form action={deleteContentAction} className="mt-4">
              <input type="hidden" name="id" value={entry.id} />
              <ConfirmSubmitButton
                confirmText={`Delete "${entry.title}"? This cannot be undone.`}
                className="text-xs font-semibold text-danger hover:underline"
              >
                Delete draft
              </ConfirmSubmitButton>
            </form>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
