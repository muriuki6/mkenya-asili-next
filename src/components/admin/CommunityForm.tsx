import { Field, TextInput, TextArea, Select } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";

type Community = {
  id?: string;
  name?: string;
  county?: string;
  status?: string;
  summary?: string;
  description?: string;
  lat?: number;
  lon?: number;
};

export default function CommunityForm({
  action,
  community,
  error
}: {
  action: (formData: FormData) => void;
  community?: Community;
  error?: string;
}) {
  return (
    <form action={action} className="admin-form mt-6 space-y-5">
      {error && <Alert tone="error">{error}</Alert>}
      {community?.id && <input type="hidden" name="id" value={community.id} />}
      <Field label="Name" htmlFor="name">
        <TextInput id="name" name="name" required defaultValue={community?.name} />
      </Field>
      <Field label="County" htmlFor="county">
        <TextInput id="county" name="county" required defaultValue={community?.county} />
      </Field>
      <Field label="Status" htmlFor="status">
        <Select id="status" name="status" defaultValue={community?.status ?? "FUTURE"}>
          <option value="ACTIVE">Active</option>
          <option value="FUTURE">Future</option>
        </Select>
      </Field>
      <Field label="Summary" htmlFor="summary" hint="One line, shown on community cards.">
        <TextInput id="summary" name="summary" required defaultValue={community?.summary} />
      </Field>
      <Field label="Description" htmlFor="description">
        <TextArea id="description" name="description" required defaultValue={community?.description} />
      </Field>
      <div className="grid sm:grid-cols-2 gap-5">
        <Field label="Latitude" htmlFor="lat">
          <TextInput id="lat" name="lat" type="number" step="any" required defaultValue={community?.lat} />
        </Field>
        <Field label="Longitude" htmlFor="lon">
          <TextInput id="lon" name="lon" type="number" step="any" required defaultValue={community?.lon} />
        </Field>
      </div>
      <button type="submit" className="min-h-[46px] px-6 rounded-full bg-brand text-bone text-sm font-semibold">
        {community?.id ? "Save changes" : "Create community"}
      </button>
    </form>
  );
}
