import { Field, TextInput, Select } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";

type Bracelet = {
  id?: string;
  code?: string;
  designId?: string;
  artisanId?: string;
  communityId?: string;
  collection?: string;
  editionNumber?: number;
  editionSize?: number;
  priceUSD?: number;
  status?: string;
};

export default function BraceletForm({
  action,
  bracelet,
  designs,
  artisans,
  communities,
  collections,
  error
}: {
  action: (formData: FormData) => void;
  bracelet?: Bracelet;
  designs: { id: string; name: string }[];
  artisans: { id: string; name: string }[];
  communities: { id: string; name: string }[];
  /** Managed collection names. When given, the collection is chosen rather than typed. */
  collections?: string[];
  error?: string;
}) {
  return (
    <form action={action} className="admin-form mt-6 space-y-5">
      {error && <Alert tone="error">{error}</Alert>}
      {bracelet?.id && <input type="hidden" name="id" value={bracelet.id} />}
      <Field label="Code" htmlFor="code" hint="Unique, e.g. MB013">
        <TextInput id="code" name="code" required defaultValue={bracelet?.code} />
      </Field>
      <Field label="Design" htmlFor="designId">
        <Select id="designId" name="designId" required defaultValue={bracelet?.designId}>
          <option value="">Choose</option>
          {designs.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Select>
      </Field>
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Artisan" htmlFor="artisanId">
          <Select id="artisanId" name="artisanId" required defaultValue={bracelet?.artisanId}>
            <option value="">Choose</option>
            {artisans.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
        <Field label="Community" htmlFor="communityId">
          <Select id="communityId" name="communityId" required defaultValue={bracelet?.communityId}>
            <option value="">Choose</option>
            {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Collection" htmlFor="collection">
        {collections && collections.length > 0 ? (
          <Select id="collection" name="collection" required defaultValue={bracelet?.collection ?? collections[0]}>
            {bracelet?.collection && !collections.includes(bracelet.collection) && <option value={bracelet.collection}>{bracelet.collection}</option>}
            {collections.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        ) : (
          <TextInput id="collection" name="collection" required defaultValue={bracelet?.collection ?? "Heritage Collection"} />
        )}
      </Field>
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Edition number" htmlFor="editionNumber">
          <TextInput id="editionNumber" name="editionNumber" type="number" min={1} required defaultValue={bracelet?.editionNumber} />
        </Field>
        <Field label="Edition size" htmlFor="editionSize">
          <TextInput id="editionSize" name="editionSize" type="number" min={1} required defaultValue={bracelet?.editionSize ?? 100} />
        </Field>
      </div>
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Price (USD)" htmlFor="priceUSD">
          <TextInput id="priceUSD" name="priceUSD" type="number" min={0} step="0.01" required defaultValue={bracelet?.priceUSD} />
        </Field>
      </div>
      <Field label="Status" htmlFor="status">
        <Select id="status" name="status" defaultValue={bracelet?.status ?? "IN_STOCK"}>
          <option value="IN_STOCK">In stock</option>
          <option value="SOLD">Sold</option>
          <option value="ACTIVATED">Activated</option>
        </Select>
      </Field>
      <button type="submit" className="min-h-[46px] px-6 rounded-full bg-brand text-bone text-sm font-semibold">
        {bracelet?.id ? "Save changes" : "Create bracelet"}
      </button>
    </form>
  );
}
