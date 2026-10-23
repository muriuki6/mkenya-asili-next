import { Field, TextInput, TextArea, Select } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";

type Artisan = {
  id?: string;
  communityId?: string;
  name?: string;
  origin?: string;
  bio?: string;
  craftHistory?: string;
  specialization?: string;
  yearsActive?: number;
  piecesMade?: number;
  countriesReached?: number;
  quote?: string;
};

export default function ArtisanForm({
  action,
  artisan,
  communities,
  error
}: {
  action: (formData: FormData) => void;
  artisan?: Artisan;
  communities: { id: string; name: string }[];
  error?: string;
}) {
  return (
    <form action={action} className="admin-form mt-6 space-y-5">
      {error && <Alert tone="error">{error}</Alert>}
      {artisan?.id && <input type="hidden" name="id" value={artisan.id} />}
      <Field label="Community" htmlFor="communityId">
        <Select id="communityId" name="communityId" required defaultValue={artisan?.communityId}>
          <option value="">Choose a community</option>
          {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label="Name" htmlFor="name">
        <TextInput id="name" name="name" required defaultValue={artisan?.name} />
      </Field>
      <Field label="Origin" htmlFor="origin" hint="e.g. Kajiado County, Rift Valley, Kenya">
        <TextInput id="origin" name="origin" required defaultValue={artisan?.origin} />
      </Field>
      <Field label="Specialisation" htmlFor="specialization">
        <TextInput id="specialization" name="specialization" required defaultValue={artisan?.specialization} />
      </Field>
      <Field label="Biography" htmlFor="bio">
        <TextArea id="bio" name="bio" required defaultValue={artisan?.bio} />
      </Field>
      <Field label="Craft history" htmlFor="craftHistory">
        <TextArea id="craftHistory" name="craftHistory" required defaultValue={artisan?.craftHistory} />
      </Field>
      <Field label="Quote" htmlFor="quote">
        <TextArea id="quote" name="quote" required defaultValue={artisan?.quote} />
      </Field>
      <div className="grid sm:grid-cols-3 gap-4">
        <Field label="Years active" htmlFor="yearsActive">
          <TextInput id="yearsActive" name="yearsActive" type="number" min={0} required defaultValue={artisan?.yearsActive} />
        </Field>
        <Field label="Pieces made" htmlFor="piecesMade">
          <TextInput id="piecesMade" name="piecesMade" type="number" min={0} required defaultValue={artisan?.piecesMade} />
        </Field>
        <Field label="Countries reached" htmlFor="countriesReached">
          <TextInput id="countriesReached" name="countriesReached" type="number" min={0} required defaultValue={artisan?.countriesReached} />
        </Field>
      </div>
      <button type="submit" className="min-h-[46px] px-6 rounded-full bg-brand text-bone text-sm font-semibold">
        {artisan?.id ? "Save changes" : "Create artisan"}
      </button>
    </form>
  );
}
