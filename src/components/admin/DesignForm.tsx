import { Field, TextInput, TextArea, Select } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";

type Design = {
  id?: string;
  name?: string;
  communityId?: string;
  artisanId?: string;
  story?: string;
  designInspiration?: string;
  dailyLifeContext?: string;
  symbolicPatterns?: string;
  livingTradition?: string;
  colors?: string;
  category?: string;
  status?: string;
  publishAt?: Date | null;
  seoTitle?: string | null;
  metaDescription?: string | null;
  tags?: string | null;
  displayOrder?: number;
};

/** A Date as the value of a datetime-local input, in Nairobi time (UTC+3). */
function nairobiLocal(d?: Date | null) {
  if (!d) return "";
  return new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 16);
}

export default function DesignForm({
  action,
  design,
  communities,
  artisans,
  categories,
  error,
  canPublish = false,
  allDesigns = [],
  relatedIds = []
}: {
  action: (formData: FormData) => void;
  design?: Design;
  communities: { id: string; name: string }[];
  artisans: { id: string; name: string }[];
  /** Managed category names. When given, category is chosen rather than typed. */
  categories?: string[];
  error?: string;
  canPublish?: boolean;
  allDesigns?: { id: string; name: string }[];
  relatedIds?: string[];
}) {
  return (
    <form action={action} className="admin-form mt-6 space-y-5">
      {error && <Alert tone="error">{error}</Alert>}
      {design?.id && <input type="hidden" name="id" value={design.id} />}
      <Field label="Name" htmlFor="name">
        <TextInput id="name" name="name" required defaultValue={design?.name} />
      </Field>
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Community" htmlFor="communityId">
          <Select id="communityId" name="communityId" required defaultValue={design?.communityId}>
            <option value="">Choose</option>
            {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="Artisan" htmlFor="artisanId">
          <Select id="artisanId" name="artisanId" required defaultValue={design?.artisanId}>
            <option value="">Choose</option>
            {artisans.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Category" htmlFor="category">
        {categories && categories.length > 0 ? (
          <Select id="category" name="category" required defaultValue={design?.category ?? categories[0]}>
            {design?.category && !categories.includes(design.category) && <option value={design.category}>{design.category}</option>}
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        ) : (
          <TextInput id="category" name="category" required defaultValue={design?.category ?? "Bracelets"} />
        )}
      </Field>
      <Field label="Bead colours" htmlFor="colors" hint="Comma-separated: red, white, green, gold, blue, black">
        <TextInput id="colors" name="colors" required defaultValue={design?.colors} placeholder="red,white,green,gold" />
      </Field>
      <Field label="Story" htmlFor="story">
        <TextArea id="story" name="story" required defaultValue={design?.story} />
      </Field>
      <Field label="Design inspiration" htmlFor="designInspiration">
        <TextArea id="designInspiration" name="designInspiration" required defaultValue={design?.designInspiration} />
      </Field>
      <Field label="Beadwork in daily life" htmlFor="dailyLifeContext">
        <TextArea id="dailyLifeContext" name="dailyLifeContext" required defaultValue={design?.dailyLifeContext} />
      </Field>
      <Field label="Symbolic patterns" htmlFor="symbolicPatterns">
        <TextArea id="symbolicPatterns" name="symbolicPatterns" required defaultValue={design?.symbolicPatterns} />
      </Field>
      <Field label="Living tradition" htmlFor="livingTradition">
        <TextArea id="livingTradition" name="livingTradition" required defaultValue={design?.livingTradition} />
      </Field>
      <fieldset className="rounded-2xl border border-ink/12 bg-white p-5 space-y-5">
        <legend className="px-2 font-mono text-label uppercase tracking-wider text-stone">Publication and search</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Status" htmlFor="status" hint={canPublish ? "Only published designs appear in the shop, search and collections." : "You can't change publication; ask someone with publish permission."}>
            <Select id="status" name="status" defaultValue={design?.status ?? (design?.id ? "PUBLISHED" : "DRAFT")} disabled={!canPublish}>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="ARCHIVED">Archived</option>
            </Select>
          </Field>
          <Field label="Publish on (Nairobi time)" htmlFor="publishAt" hint="Optional. A published design stays hidden until this moment.">
            <TextInput id="publishAt" name="publishAt" type="datetime-local" defaultValue={nairobiLocal(design?.publishAt)} disabled={!canPublish} />
          </Field>
        </div>
        <Field label="SEO title" htmlFor="seoTitle"><TextInput id="seoTitle" name="seoTitle" maxLength={70} defaultValue={design?.seoTitle ?? ""} /></Field>
        <Field label="Meta description" htmlFor="metaDescription"><TextInput id="metaDescription" name="metaDescription" maxLength={200} defaultValue={design?.metaDescription ?? ""} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Tags" htmlFor="tags" hint="Comma-separated."><TextInput id="tags" name="tags" defaultValue={design?.tags ?? ""} /></Field>
          <Field label="Display order" htmlFor="displayOrder" hint="Lower numbers first among equals."><TextInput id="displayOrder" name="displayOrder" inputMode="numeric" defaultValue={String(design?.displayOrder ?? 0)} /></Field>
        </div>
        {allDesigns.length > 0 && (
          <Field label="Related designs" htmlFor="relatedIds" hint="Shown on this design’s page as “You may also like”. Hold Ctrl/Cmd to pick several.">
            <select id="relatedIds" name="relatedIds" multiple size={Math.min(6, allDesigns.length)} defaultValue={relatedIds} className="block w-full rounded-[10px] border border-ink/20 bg-white px-3 py-2">
              {allDesigns.filter((d) => d.id !== design?.id).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </Field>
        )}
      </fieldset>
      <button type="submit" className="min-h-[46px] px-6 rounded-full bg-brand text-bone text-sm font-semibold">
        {design?.id ? "Save changes" : "Create design"}
      </button>
    </form>
  );
}
