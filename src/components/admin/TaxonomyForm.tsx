import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import { Field, TextInput, TextArea, Select } from "@/components/ui/Field";
import { beadHex } from "@/lib/bead-colors";
import { createCategoryAction, createCollectionAction, updateCategoryAction, updateCollectionAction } from "@/lib/admin-actions/taxonomy";
import type { AdminRow, Kind, PickerDesign } from "@/lib/queries/collections";

type Cover = { id: string; alt: string; designName: string };

/** One form for both kinds: details, a cover chosen from real photographs, and which designs belong. */
export default function TaxonomyForm({
  kind, row, designs, covers, error, saved
}: {
  kind: Kind; row?: AdminRow; designs: PickerDesign[]; covers: Cover[]; error?: string; saved?: boolean;
}) {
  const isCol = kind === "collection";
  const base = isCol ? "/admin/collections" : "/admin/categories";
  const action = row ? (isCol ? updateCollectionAction : updateCategoryAction) : isCol ? createCollectionAction : createCategoryAction;
  const where = (d: PickerDesign) => (isCol ? d.collection : d.category);

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-sm"><Link href={base} className="text-brand underline underline-offset-4">← {isCol ? "Collections" : "Categories"}</Link></p>
      <h1 className="mt-3 font-display text-4xl">{row ? `Edit ${row.label}` : `New ${kind}`}</h1>
      <div className="mt-4 space-y-3" aria-live="polite">
        {saved && <Alert tone="success">Saved. The public site is updated.</Alert>}
        {error && <Alert tone="error">{error}</Alert>}
      </div>

      <form action={action} className="admin-form mt-6 space-y-7">
        {row && <input type="hidden" name="id" value={row.id} />}
        <Field label={isCol ? "Title" : "Name"} htmlFor="label" hint={row ? "Renaming updates every piece in it. Its web address stays the same." : undefined}>
          <TextInput id="label" name={isCol ? "title" : "name"} required maxLength={80} defaultValue={row?.label} />
        </Field>
        <Field label="Description" htmlFor="description" hint="Shown on its public page. Up to 600 characters.">
          <TextArea id="description" name="description" rows={4} maxLength={600} defaultValue={row?.description} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Visibility" htmlFor="status">
            <Select id="status" name="status" defaultValue={row?.status ?? "DRAFT"}>
              <option value="DRAFT">Draft (hidden)</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived (hidden)</option>
            </Select>
          </Field>
          <Field label="Order" htmlFor="position" hint="Lower comes first.">
            <TextInput id="position" name="position" type="number" min={0} max={999} defaultValue={row?.position ?? 0} />
          </Field>
          {isCol && (
            <label className="flex items-center gap-3 pt-7 text-sm font-medium">
              <input type="checkbox" name="featured" defaultChecked={row?.featured} className="h-4 w-4 accent-brand" /> Featured
            </label>
          )}
        </div>

        <fieldset>
          <legend className="font-mono text-label uppercase tracking-wider text-stone">Cover photograph</legend>
          {covers.length === 0 ? (
            <p className="mt-2 text-meta text-stone">
              {row ? "None of its designs have photographs yet, so it uses its colour ring." : "Add designs below and save, then you can choose a cover from their photographs."}
            </p>
          ) : (
            <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
              <li>
                <label className="block cursor-pointer text-center text-xs">
                  <span className="grid aspect-square place-items-center border border-dashed border-ink/30 bg-bone-dim">Auto</span>
                  <input type="radio" name="coverImageId" value="" defaultChecked={!row?.coverImageId} className="mt-1.5 accent-brand" /> First photo
                </label>
              </li>
              {covers.map((c) => (
                <li key={c.id}>
                  <label className="block cursor-pointer text-center text-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/product-image/${c.id}?size=thumb`} alt={c.alt || c.designName} loading="lazy" className="aspect-square w-full object-cover" />
                    <input type="radio" name="coverImageId" value={c.id} defaultChecked={row?.coverImageId === c.id} className="mt-1.5 accent-brand" /> <span className="sr-only">Use this photo of </span>{c.designName}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>

        <fieldset>
          <legend className="font-mono text-label uppercase tracking-wider text-stone">{isCol ? "Designs in this collection" : "Designs in this category"}</legend>
          <p className="mt-1 text-meta text-stone">A design sits in one {kind} at a time. Ticking one that is elsewhere moves it here.</p>
          {designs.length === 0 ? (
            <p className="mt-3 text-sm text-stone">There are no designs yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
              {designs.map((d) => {
                const member = !!row && where(d) === row.label;
                return (
                  <li key={d.id}>
                    <label className="flex min-h-[52px] cursor-pointer items-center gap-3 py-2">
                      <input type="checkbox" name="designIds" value={d.id} defaultChecked={member} className="h-4 w-4 flex-none accent-brand" />
                      <span className="flex flex-none gap-1" aria-label={`Colours: ${d.colors}`}>
                        {d.colors.split(",").map((color) => <i key={color} title={color.trim()} className="h-3 w-3 rounded-full border border-ink/15 not-italic" style={{ backgroundColor: beadHex(color) }} />)}
                      </span>
                      <span className="min-w-0 flex-1 text-[0.9375rem]">{d.name}</span>
                      {!member && where(d) && <span className="text-xs text-stone">now in {where(d)}</span>}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </fieldset>

        <div className="flex gap-3">
          <button type="submit" className="admin-btn">{row ? "Save changes" : `Create ${kind}`}</button>
          <Link href={base} className="inline-flex min-h-[44px] items-center px-4 text-sm font-medium text-stone hover:text-ink">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
