import { Field, TextInput, TextArea, Select } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { MEMBER_ROLE_LABELS } from "@/lib/admin/members";

/**
 * The member form.
 *
 * Two omissions are the interesting part of this component, and both are on
 * purpose rather than unfinished:
 *
 *  - **There is no consent control.** Consent to be named publicly is not
 *    something you fill in while adding somebody. It is recorded afterwards, from
 *    the member's record, by a deliberate act — because a form that creates a
 *    person and asserts their consent in one submit leaves no point at which
 *    anybody decided it. The copy below the submit button says where to go.
 *
 *  - **There is no community picker when editing.** A member belongs to one
 *    community, and moving them is refused by the domain layer rather than
 *    performed, because the old community has to lose its record of them
 *    deliberately. Offering a picker that always fails would be worse than
 *    showing the community as a fact about the record.
 */

type Member = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  bio?: string | null;
  communityId?: string;
  communityName?: string;
};

export default function MemberForm({
  action,
  member,
  communities,
  error,
  notice
}: {
  action: (formData: FormData) => void;
  member?: Member;
  communities: { id: string; name: string }[];
  error?: string;
  notice?: string;
}) {
  const editing = Boolean(member?.id);

  return (
    <form action={action} className="admin-form mt-6 space-y-5">
      {error && <Alert tone="error">{error}</Alert>}
      {notice && <Alert tone="info">{notice}</Alert>}
      {member?.id && <input type="hidden" name="id" value={member.id} />}

      {/* Exactly one control for `communityId` on each path, and it is the one
          that submits it. The picker on create and the hidden field on edit must
          not both exist: two inputs of the same name means the action reads
          whichever the browser happens to send last, which is the kind of thing
          that records a member against no community at all. */}
      {editing ? (
        <input type="hidden" name="communityId" value={member?.communityId ?? ""} />
      ) : null}

      <Field label="Full name" htmlFor="name">
        <TextInput id="name" name="name" required defaultValue={member?.name} />
      </Field>

      <Field label="Email" htmlFor="email" hint="How the community reaches them. Not shown publicly.">
        <TextInput id="email" name="email" type="email" required defaultValue={member?.email} />
      </Field>

      {editing ? (
        <div>
          <p className="mb-1.5 font-mono text-label uppercase tracking-wider text-stone">Community</p>
          <p className="min-h-[46px] rounded-[3px] border border-dashed border-ink/20 px-3.5 py-3 text-[0.9375rem] text-stone">
            {member?.communityName}
          </p>
          <p className="mt-1.5 text-meta text-stone">
            A member belongs to one community. To move them, remove the record and add them to the
            new one, so the community they are leaving loses its record of them on purpose.
          </p>
        </div>
      ) : (
        <Field label="Community" htmlFor="communityId">
          <Select
            id="communityId"
            name="communityId"
            required
            defaultValue={member?.communityId ?? ""}
          >
            <option value="" disabled>
              Choose a community…
            </option>
            {communities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <Field label="Role" htmlFor="role">
        <Select id="role" name="role" defaultValue={member?.role ?? "MEMBER"}>
          {MEMBER_ROLE_LABELS.map((r) => (
            <option key={r.key} value={r.key}>
              {r.label} — {r.blurb}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Note" htmlFor="bio" hint="What this person does for the community. Shown publicly only if they have consented.">
        <TextArea id="bio" name="bio" defaultValue={member?.bio ?? ""} />
      </Field>

      <button
        type="submit"
        className="min-h-[46px] rounded-full bg-brand px-6 text-sm font-semibold text-bone transition-colors hover:bg-brand-deep"
      >
        {editing ? "Save changes" : "Add member"}
      </button>

      {!editing && (
        <p className="text-meta text-stone">
          Adding someone records them as a member. It does not record their consent to be named
          publicly — that is a separate step on their record, once you have asked them.
        </p>
      )}
    </form>
  );
}
