import Image from "next/image";
import { Field, TextInput, TextArea } from "@/components/ui/Field";
import { Chip } from "@/components/ui/SectionHeader";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import {
  addContentMediaAction,
  removeContentMediaAction,
  setContentCoverAction
} from "@/lib/admin-actions/content";
import type { ContentStatus } from "@/db/schema";

/**
 * An entry's images: the one cover, and the gallery beneath it.
 *
 * This is the only place in the console where a URL is typed by a person and
 * rendered straight into the page, so two decisions here are worth stating.
 *
 * **`next/image` with `unoptimized`,** the same way the content listing renders
 * a cover. `next.config.mjs` declares no `remotePatterns`, which is the right
 * default: the image optimizer proxies and caches whatever host it is given,
 * so leaving it closed stops an editor-supplied address from making this
 * application fetch from an arbitrary origin on demand. `unoptimized` keeps
 * `next/image`'s box and alt-text handling without opening that boundary.
 * The public journal listing will need a real host allowlist eventually, and
 * that has to be a deliberate decision about which origins may be proxied
 * rather than a side effect of this form.
 *
 * **The cover is a separate form from the gallery.** They are different acts:
 * one cover per entry, and on a live entry the cover is the thing customers see,
 * so it is gated separately. Merging them into one "add image" form would make
 * a second cover reachable by accident and would blur who is allowed to change
 * what the public sees.
 */
export function ContentMediaPanel({
  entryId,
  status,
  media,
  canUpdate,
  canPublish
}: {
  entryId: string;
  status: ContentStatus;
  media: { id: string; url: string; alt: string; caption: string | null; role: "FEATURED" | "GALLERY" }[];
  canUpdate: boolean;
  canPublish: boolean;
}) {
  const cover = media.find((m) => m.role === "FEATURED") ?? null;
  const gallery = media.filter((m) => m.role === "GALLERY");

  // Mirrors `mediaPermission` in the domain layer, so the form is not offered to
  // someone the server will refuse. The server still decides; this only avoids
  // presenting a choice that is guaranteed to fail.
  const isLive = status === "PUBLISHED" || status === "SCHEDULED";
  const canSetCover = isLive ? canPublish : canUpdate;
  const canAddGallery = canUpdate;

  return (
    <section className="mt-12 border-t border-ink/15 pt-8">
      <h2 className="font-mono text-label uppercase tracking-wider text-stone">Images</h2>
      <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
        The cover is the image a reader sees in listings. Alt text is required on every image — it
        is what a screen reader reads and what makes the image findable.
      </p>

      {/* ── Cover ──────────────────────────────────────────────── */}
      <div className="mt-6">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-title-xs text-ink">Cover</h3>
          {cover ? (
            <span className="font-mono text-label uppercase tracking-wider text-stone-faint">
              shown in listings
            </span>
          ) : null}
        </div>

        {cover ? (
          <div className="mt-3 flex flex-wrap items-start gap-5">
            <Image
              src={cover.url}
              alt={cover.alt}
              width={400}
              height={280}
              unoptimized
              sizes="160px"
              className="h-28 w-40 flex-none rounded-[3px] border border-ink/15 object-cover"
            />
            <div className="min-w-[16rem] flex-1">
              <p className="text-[0.8125rem] leading-relaxed text-stone">{cover.alt}</p>
              {cover.caption ? (
                <p className="mt-1 text-[0.75rem] leading-relaxed text-stone-faint">
                  {cover.caption}
                </p>
              ) : null}
              <p className="mt-2 break-all font-mono text-[0.6875rem] text-stone-faint">
                {cover.url}
              </p>

              {canSetCover ? (
                <form action={removeContentMediaAction} className="mt-3">
                  <input type="hidden" name="id" value={entryId} />
                  <input type="hidden" name="mediaId" value={cover.id} />
                  <ConfirmSubmitButton
                    confirmText="Remove the cover image? The entry keeps its text; it just loses its picture in listings."
                    className="text-xs font-semibold text-danger hover:underline"
                  >
                    Remove cover
                  </ConfirmSubmitButton>
                </form>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-[0.9375rem] text-stone-faint">
            No cover image. Listings will show the placeholder.
          </p>
        )}

        {canSetCover ? (
          <form action={setContentCoverAction} className="mt-5 max-w-2xl space-y-4 border-t border-ink/12 pt-5">
            <input type="hidden" name="id" value={entryId} />
            <p className="font-mono text-label uppercase tracking-wider text-stone-faint">
              {cover ? "Replace the cover" : "Set the cover"}
            </p>

            <Field
              label="Image location"
              htmlFor="cover-url"
              hint="A path on this site (/photos/x.jpg) or an http:// or https:// address."
            >
              <TextInput id="cover-url" name="url" type="text" required defaultValue={cover?.url ?? ""} />
            </Field>

            <Field
              label="Alt text"
              htmlFor="cover-alt"
              hint="What the photograph actually shows. Required."
            >
              <TextInput
                id="cover-alt"
                name="alt"
                type="text"
                required
                minLength={3}
                defaultValue={cover?.alt ?? ""}
              />
            </Field>

            <Field label="Caption (optional)" htmlFor="cover-caption">
              <TextInput
                id="cover-caption"
                name="caption"
                type="text"
                defaultValue={cover?.caption ?? ""}
              />
            </Field>

            <button
              type="submit"
              className="min-h-[42px] rounded-[3px] bg-brand px-5 text-[0.875rem] font-medium text-bone transition-opacity hover:opacity-90"
            >
              {cover ? "Replace cover" : "Set cover"}
            </button>
          </form>
        ) : null}

        {isLive && canUpdate && !canPublish ? (
          <p className="mt-4 max-w-prose text-meta leading-relaxed text-stone">
            This entry is public, so its cover is part of what customers see — changing it is a
            publication decision, and it takes a different permission from editing the text.
          </p>
        ) : null}
      </div>

      {/* ── Gallery ────────────────────────────────────────────── */}
      <div className="mt-10 border-t border-ink/12 pt-8">
        <h3 className="text-title-xs text-ink">Gallery</h3>

        {gallery.length === 0 ? (
          <p className="mt-3 text-[0.9375rem] text-stone-faint">No other images.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {gallery.map((m) => (
              <li key={m.id} className="flex flex-wrap items-start gap-4">
                <Image
                  src={m.url}
                  alt={m.alt}
                  width={280}
                  height={200}
                  unoptimized
                  sizes="112px"
                  className="h-20 w-28 flex-none rounded-[3px] border border-ink/15 object-cover"
                />
                <div className="min-w-[14rem] flex-1">
                  <p className="text-[0.8125rem] leading-relaxed text-stone">{m.alt}</p>
                  {m.caption ? (
                    <p className="mt-0.5 text-[0.75rem] leading-relaxed text-stone-faint">
                      {m.caption}
                    </p>
                  ) : null}
                  {canUpdate ? (
                    <form action={removeContentMediaAction} className="mt-2">
                      <input type="hidden" name="id" value={entryId} />
                      <input type="hidden" name="mediaId" value={m.id} />
                      <ConfirmSubmitButton
                        confirmText="Remove this image? This cannot be undone."
                        className="text-xs font-semibold text-danger hover:underline"
                      >
                        Remove
                      </ConfirmSubmitButton>
                    </form>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}

        {canAddGallery ? (
          <form action={addContentMediaAction} className="mt-5 max-w-2xl space-y-4 border-t border-ink/12 pt-5">
            <input type="hidden" name="id" value={entryId} />
            <Field
              label="Add an image"
              htmlFor="gallery-url"
              hint="A path on this site or an http:// or https:// address."
            >
              <TextInput id="gallery-url" name="url" type="text" required />
            </Field>

            <Field label="Alt text" htmlFor="gallery-alt" hint="Required.">
              <TextInput id="gallery-alt" name="alt" type="text" required minLength={3} />
            </Field>

            <Field label="Caption (optional)" htmlFor="gallery-caption">
              <TextInput id="gallery-caption" name="caption" type="text" />
            </Field>

            <button
              type="submit"
              className="min-h-[42px] rounded-[3px] border border-ink/25 px-5 font-mono text-label uppercase tracking-wider text-ink transition-colors hover:border-ink/50"
            >
              Add image
            </button>
          </form>
        ) : null}
      </div>
    </section>
  );
}
