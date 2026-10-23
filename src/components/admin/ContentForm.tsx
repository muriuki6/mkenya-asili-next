import { Field, TextInput, TextArea, Select } from "@/components/ui/Field";
import { CONTENT_KINDS } from "@/lib/admin/content";
import type { ContentKind } from "@/db/schema";

export type ContentFormValues = {
  id?: string;
  slug?: string | null;
  kind: ContentKind;
  title: string;
  summary: string;
  body: string;
  author: string;
  communityId?: string | null;
  artisanId?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoCanonical?: string | null;
};

export type ContentFormOptions = {
  communities: { id: string; name: string }[];
  artisans: { id: string; name: string }[];
  /** A published entry keeps its address, so the field becomes read-only. */
  slugLocked?: boolean;
};

/**
 * The content form, shared by the create and edit screens.
 *
 * One component for both, because a create form and an edit form that drift
 * apart is how a field ends up editable on one screen and not the other. The
 * only difference is what the action does with it.
 */
export default function ContentForm({
  values,
  options,
  action,
  submitLabel
}: {
  values: ContentFormValues;
  options: ContentFormOptions;
  action: (formData: FormData) => void;
  submitLabel: string;
}) {
  return (
    <form action={action} className="admin-form space-y-6">
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <Field label="Title" htmlFor="title" hint="What the entry is called, and what search will find it by.">
        <TextInput id="title" name="title" required defaultValue={values.title} />
      </Field>

      <Field label="Kind" htmlFor="kind">
        <Select id="kind" name="kind" defaultValue={values.kind}>
          {CONTENT_KINDS.map((k) => (
            <option key={k.key} value={k.key}>
              {k.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Web address"
        htmlFor="slug"
        hint={
          options.slugLocked
            ? "This entry has been published, so its address is fixed. Duplicate it to publish something new at a different address."
            : "Left blank, it is made from the title. This is the address the entry lives at."
        }
      >
        <TextInput
          id="slug"
          name="slug"
          defaultValue={values.slug ?? ""}
          placeholder="made-from-the-title"
          readOnly={options.slugLocked}
          className={options.slugLocked ? "opacity-60" : undefined}
        />
      </Field>

      <Field
        label="Standfirst"
        htmlFor="summary"
        hint="One or two sentences, shown in listings and used as the meta description if you do not write your own."
      >
        <TextArea id="summary" name="summary" required rows={3} defaultValue={values.summary} />
      </Field>

      <Field
        label="Body"
        htmlFor="body"
        hint="Plain text. Blank lines separate paragraphs."
      >
        <TextArea id="body" name="body" required rows={16} defaultValue={values.body} />
      </Field>

      <Field label="Credited to" htmlFor="author" hint="The person it is credited to, who need not have an account here.">
        <TextInput id="author" name="author" required defaultValue={values.author} />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          label="Community"
          htmlFor="communityId"
          hint="Optional. Only for a piece that is about one community."
        >
          <Select id="communityId" name="communityId" defaultValue={values.communityId ?? ""}>
            <option value="">Not about a community</option>
            {options.communities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Artisan" htmlFor="artisanId" hint="Optional. Only for a piece about one maker.">
          <Select id="artisanId" name="artisanId" defaultValue={values.artisanId ?? ""}>
            <option value="">Not about one artisan</option>
            {options.artisans.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <details className="rounded-[3px] border border-ink/15 px-4 py-3">
        <summary className="cursor-pointer font-mono text-label uppercase tracking-wider text-stone">
          Search listing
        </summary>
        <div className="mt-5 space-y-6">
          <Field label="Meta title" htmlFor="seoTitle" hint="Optional. Defaults to the title.">
            <TextInput id="seoTitle" name="seoTitle" defaultValue={values.seoTitle ?? ""} />
          </Field>
          <Field
            label="Meta description"
            htmlFor="seoDescription"
            hint="Optional. Defaults to the standfirst. About 155 characters is the useful length."
          >
            <TextArea id="seoDescription" name="seoDescription" rows={2} defaultValue={values.seoDescription ?? ""} />
          </Field>
          <Field
            label="Canonical address"
            htmlFor="seoCanonical"
            hint="Optional, and only if this piece first appeared somewhere else."
          >
            <TextInput id="seoCanonical" name="seoCanonical" defaultValue={values.seoCanonical ?? ""} />
          </Field>
        </div>
      </details>

      <div className="border-t border-ink/15 pt-6">
        <button
          type="submit"
          className="rounded-[3px] bg-ink px-5 py-2.5 font-mono text-label uppercase tracking-wider text-bone transition-opacity hover:opacity-90"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
