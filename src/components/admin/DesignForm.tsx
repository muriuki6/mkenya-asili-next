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
};

export default function DesignForm({
  action,
  design,
  communities,
  artisans,
  categories,
  error
}: {
  action: (formData: FormData) => void;
  design?: Design;
  communities: { id: string; name: string }[];
  artisans: { id: string; name: string }[];
  /** Managed category names. When given, category is chosen rather than typed. */
  categories?: string[];
  error?: string;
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
      <button type="submit" className="min-h-[46px] px-6 rounded-full bg-brand text-bone text-sm font-semibold">
        {design?.id ? "Save changes" : "Create design"}
      </button>
    </form>
  );
}
