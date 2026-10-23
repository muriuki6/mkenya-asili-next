import { Field, TextInput, TextArea, Select } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";

type Community = { id: string; name: string };

type Initiative = {
  id?: string;
  title?: string;
  description?: string;
  partner?: string;
  status?: string;
  targetDate?: Date | string | null;
  amountUSD?: number;
  communityId?: string;
};

export default function ImpactInitiativeForm({
  action,
  communities,
  initiative,
  error
}: {
  action: (formData: FormData) => void;
  communities: Community[];
  initiative?: Initiative;
  error?: string;
}) {
  // Stored as a timestamp; a date input needs `yyyy-MM-dd`, so it is
  // normalised here rather than at the edge.
  const target = initiative?.targetDate
    ? new Date(initiative.targetDate).toISOString().slice(0, 10)
    : "";

  return (
    <form action={action} className="admin-form mt-8 space-y-6">
      {error && <Alert tone="error">{error}</Alert>}
      {initiative?.id && <input type="hidden" name="id" value={initiative.id} />}

      <Field label="Title" htmlFor="title">
        <TextInput id="title" name="title" required defaultValue={initiative?.title} />
      </Field>

      <Field label="Description" htmlFor="description" hint="What the initiative does, in plain words.">
        <TextArea
          id="description"
          name="description"
          required
          defaultValue={initiative?.description}
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Community" htmlFor="communityId">
          <Select
            id="communityId"
            name="communityId"
            required
            defaultValue={initiative?.communityId ?? communities[0]?.id}
          >
            {communities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Partner" htmlFor="partner" hint="The organisation delivering it.">
          <TextInput id="partner" name="partner" required defaultValue={initiative?.partner} />
        </Field>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <Field label="Amount (USD)" htmlFor="amountUSD">
          <TextInput
            id="amountUSD"
            name="amountUSD"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={initiative?.amountUSD ?? 0}
          />
        </Field>

        <Field label="Target date" htmlFor="targetDate">
          <TextInput id="targetDate" name="targetDate" type="date" required defaultValue={target} />
        </Field>

        <Field label="Status" htmlFor="status">
          <Select id="status" name="status" defaultValue={initiative?.status ?? "PLANNING"}>
            <option value="PLANNING">Planning</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETE">Complete</option>
          </Select>
        </Field>
      </div>

      <p className="text-meta leading-relaxed text-stone">
        This figure is published on the public impact page exactly as entered, so it is the amount
        committed to the initiative rather than a target.
      </p>

      <Button type="submit" size="lg">
        {initiative?.id ? "Save changes" : "Create initiative"}
      </Button>
    </form>
  );
}
