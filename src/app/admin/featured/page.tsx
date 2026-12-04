import type { Metadata } from "next";
import Link from "next/link";
import {
  FEATURED_SLOTS,
  maxForSlot,
  getFeaturedCounts,
  listFeaturedCandidates,
  listFeaturedSlots
} from "@/lib/admin/featured";
import type { FeaturedSlotKey } from "@/lib/admin/featured";
import { actorCan, requirePermission } from "@/lib/admin/actor";
import {
  moveFeaturedAction,
  promoteFeaturedAction,
  removeFeaturedAction,
  setFeaturedActiveAction,
  setFeaturedNoteAction
} from "@/lib/admin-actions/featured";
import { AdminPageHeader } from "@/components/admin/AdminChrome";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Field, Select, TextInput } from "@/components/ui/Field";
import { formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "Admin · Featured content" };

/**
 * The curation screen.
 *
 * Five independent lists, one per kind, because the five things have nothing in
 * common except that each can be promoted — a story and a bracelet are curated
 * by different decisions, and merging them into one ranked list would invent a
 * comparison between them that nobody is making.
 *
 * The order within a kind is the curation, so it is explicit: numbered, with move
 * controls that are real form submissions. A drag-and-drop list would be nicer
 * and would not work without JavaScript, and the ordering is the part of this
 * screen that must not quietly stop working.
 *
 * Everything here is honest about two different states that are easy to confuse:
 * a slot that is **switched off** (the curator's decision) and a slot whose target
 * is **no longer promotable** (a fact about the world — it sold, it was archived).
 * The second is shown, not hidden, because a promotion that silently stopped
 * working is worse than one that visibly stopped.
 */
export default async function AdminFeaturedPage({
  searchParams
}: {
  searchParams: { slot?: string; notice?: string; error?: string };
}) {
  const actor = await requirePermission("featured.view", "/admin/featured");
  const canManage = actorCan(actor, "featured.manage");

  const [slots, counts, candidatesBySlot] = await Promise.all([
    listFeaturedSlots(),
    getFeaturedCounts(),
    // All five pickers are rendered on this one screen, so all five need their
    // options. Five indexed `IN` queries, once, on a screen that is not a list
    // anybody pages through — cheaper than making one of them a navigation.
    Promise.all(
      FEATURED_SLOTS.map(async (kind) => [kind.key, await listFeaturedCandidates(kind.key)] as const)
    )
  ]);
  const candidates = Object.fromEntries(candidatesBySlot) as Record<
    FeaturedSlotKey,
    { id: string; label: string; sublabel: string | null }[]
  >;

  return (
    <div className="mx-auto max-w-[1440px]">
      <AdminPageHeader
        title="Featured content"
        description="What the site promotes, and in what order. A promotion is a statement about what somebody sees first, so it stops on its own if the thing behind it stops being promotable — sold, archived, or moved out of publication."
      />

      {searchParams.error && (
        <div className="mt-6">
          <Alert tone="error">{searchParams.error}</Alert>
        </div>
      )}
      {searchParams.notice && (
        <div className="mt-6">
          <Alert tone="success">{searchParams.notice}</Alert>
        </div>
      )}

      <div className="mt-8 grid gap-10">
        {FEATURED_SLOTS.map((kind) => {
          const group = slots.filter((s) => s.slot === kind.key);
          const count = counts[kind.key];
          const options = candidates[kind.key];
          const promoted = new Set(group.map((s) => s.entityId));
          const limit = maxForSlot(kind.key);
          const full = count.total >= limit;

          return (
            <section key={kind.key} aria-labelledby={`slot-${kind.key}`} className="border-t border-ink/15 pt-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 id={`slot-${kind.key}`} className="font-display text-2xl text-ink">
                    {kind.label}
                  </h2>
                  <p className="mt-1.5 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                    {kind.blurb}
                  </p>
                </div>
                <div className="flex flex-none items-center gap-2">
                  <Badge tone={count.live > 0 ? "brand" : "quiet"}>
                    {count.live} live
                  </Badge>
                  <Badge tone="quiet">
                    {count.total} of {limit}
                  </Badge>
                </div>
              </div>

              {group.length === 0 ? (
                <p className="mt-5 border-y border-dashed border-ink/20 py-6 text-[0.9375rem] text-stone">
                  Nothing is promoted here yet.
                </p>
              ) : (
                <ol className="mt-5 space-y-3">
                  {group.map((slot, index) => (
                    <li
                      key={slot.id}
                      className={`rounded-[3px] border bg-bone px-4 py-4 ${
                        slot.missing ? "border-danger/40" : "border-ink/15"
                      }`}
                    >
                      <div className="flex flex-wrap items-start gap-4">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full border border-ink/20 font-mono text-xs tabular-nums text-stone"
                        >
                          {index + 1}
                        </span>

                        <div className="min-w-0 flex-1">
                          {slot.missing ? (
                            <p className="font-display text-lg text-danger">
                              The thing this promoted is gone
                            </p>
                          ) : (
                            <p className="font-display text-lg leading-snug text-ink">
                              {slot.label}
                              {slot.sublabel && (
                                <span className="ml-2 font-sans text-[0.8125rem] text-stone">
                                  {slot.sublabel}
                                </span>
                              )}
                            </p>
                          )}

                          {slot.note && (
                            <p className="mt-1.5 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
                              {slot.note}
                            </p>
                          )}

                          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-[0.12em] text-stone">
                            {slot.active ? (
                              <span className="text-brand">Showing on the site</span>
                            ) : (
                              <span>Switched off</span>
                            )}
                            {slot.promotable === false && !slot.missing && (
                              <span className="text-danger">Not being shown</span>
                            )}
                            {slot.setByName && <span>Set by {slot.setByName}</span>}
                            <span>{formatDate(slot.createdAt)}</span>
                          </p>

                          {slot.blockedReason && (
                            <p className="mt-2 text-[0.875rem] leading-relaxed text-danger">
                              {slot.blockedReason}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-none flex-wrap items-center gap-2">
                          {slot.href && (
                            <a
                              href={slot.href}
                              target="_blank"
                              rel="noreferrer"
                              className="border border-ink/20 px-2.5 py-1 font-mono text-xs uppercase tracking-[0.12em] text-stone transition-colors hover:border-ink hover:text-ink"
                            >
                              View
                            </a>
                          )}

                          {canManage && (
                            <>
                              <form action={moveFeaturedAction}>
                                <input type="hidden" name="id" value={slot.id} />
                                <input type="hidden" name="direction" value="up" />
                                <button
                                  type="submit"
                                  disabled={index === 0}
                                  aria-label={`Move ${slot.label ?? "this slot"} up`}
                                  className="grid h-8 w-8 place-items-center border border-ink/20 text-stone transition-colors hover:border-ink hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                                >
                                  <span aria-hidden="true">↑</span>
                                </button>
                              </form>
                              <form action={moveFeaturedAction}>
                                <input type="hidden" name="id" value={slot.id} />
                                <input type="hidden" name="direction" value="down" />
                                <button
                                  type="submit"
                                  disabled={index === group.length - 1}
                                  aria-label={`Move ${slot.label ?? "this slot"} down`}
                                  className="grid h-8 w-8 place-items-center border border-ink/20 text-stone transition-colors hover:border-ink hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                                >
                                  <span aria-hidden="true">↓</span>
                                </button>
                              </form>
                              <form action={setFeaturedActiveAction}>
                                <input type="hidden" name="id" value={slot.id} />
                                <input type="hidden" name="active" value={slot.active ? "0" : "1"} />
                                <button
                                  type="submit"
                                  className="min-h-8 border border-ink/20 px-2.5 font-mono text-xs uppercase tracking-[0.12em] text-stone transition-colors hover:border-ink hover:text-ink"
                                >
                                  {slot.active ? "Hide" : "Show"}
                                </button>
                              </form>
                              <form action={removeFeaturedAction}>
                                <input type="hidden" name="id" value={slot.id} />
                                <ConfirmSubmitButton
                                  confirmText={`Take ${slot.label ?? "this"} off the promoted list? The slot itself goes; you can promote it again later.`}
                                >
                                  Remove
                                </ConfirmSubmitButton>
                              </form>
                            </>
                          )}
                        </div>
                      </div>

                      {canManage && (
                        <details className="mt-3 border-t border-line pt-3">
                          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.12em] text-stone transition-colors hover:text-ink">
                            Editorial note
                          </summary>
                          <form action={setFeaturedNoteAction} className="mt-3 max-w-lg">
                            <input type="hidden" name="id" value={slot.id} />
                            <Field
                              label="Note"
                              htmlFor={`note-${slot.id}`}
                              hint="Shown beside the promoted item. Leave empty for none."
                            >
                              <TextInput
                                id={`note-${slot.id}`}
                                name="note"
                                defaultValue={slot.note ?? ""}
                                placeholder="Why this one, in a line"
                              />
                            </Field>
                            <button
                              type="submit"
                              className="mt-3 min-h-[36px] border border-ink/25 px-4 font-mono text-xs uppercase tracking-[0.12em] text-ink transition-colors hover:border-ink"
                            >
                              Save note
                            </button>
                          </form>
                        </details>
                      )}
                    </li>
                  ))}
                </ol>
              )}

              {canManage && (
                <form
                  action={promoteFeaturedAction}
                  className="mt-5 flex flex-wrap items-end gap-3"
                >
                  <input type="hidden" name="slot" value={kind.key} />
                  <Field
                    label={kind.promoteLabel ?? `Promote ${kind.article} ${kind.label.toLowerCase()}`}
                    htmlFor={`promote-${kind.key}`}
                    className="min-w-[16rem] flex-1"
                    hint={
                      full
                        ? "This slot is full — take something off the list first."
                        : "Only things that could be promoted right now are listed."
                    }
                  >
                    <Select
                      id={`promote-${kind.key}`}
                      name="entityId"
                      required
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Choose one…
                      </option>
                      {options.length === 0 ? (
                        <option value="" disabled>
                          Nothing available to promote
                        </option>
                      ) : (
                        options.map((c) => (
                          <option key={c.id} value={c.id} disabled={promoted.has(c.id)}>
                            {c.label}
                            {c.sublabel ? ` — ${c.sublabel}` : ""}
                            {promoted.has(c.id) ? " (already promoted)" : ""}
                          </option>
                        ))
                      )}
                    </Select>
                  </Field>
                  <Field label="Note" htmlFor={`note-new-${kind.key}`} className="min-w-[14rem] flex-1">
                    <TextInput
                      id={`note-new-${kind.key}`}
                      name="note"
                      placeholder="Optional"
                    />
                  </Field>
                  <button
                    type="submit"
                    disabled={options.length === 0 || full}
                    className="min-h-[46px] rounded-[3px] bg-ink px-5 text-[0.875rem] font-medium text-bone transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-35"
                  >
                    Promote
                  </button>
                </form>
              )}
            </section>
          );
        })}
      </div>

      <p className="mt-10 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
        Promoting a story puts it at the top of{" "}
        <Link href="/journal" className="underline underline-offset-4">
          the journal
        </Link>{" "}
        and the homepage. A promoted piece or collection is reachable from{" "}
        <Link href="/shop" className="underline underline-offset-4">
          the shop
        </Link>
        . Pieces in <strong className="font-medium text-ink">Newly Added</strong> appear in a row at the top of the homepage on phones and tablets only. Nothing promoted here is visible until it is also published or in stock.
      </p>
    </div>
  );
}
