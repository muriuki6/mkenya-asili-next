import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission, actorCan, guardActor } from "@/lib/admin/actor";
import { createAdminAction } from "@/lib/admin-actions/users";
import { grantableRoles } from "@/lib/admin/user-policy";
import { ROLE_LABELS } from "@/lib/admin/permissions";
import { Field, TextInput, Select } from "@/components/ui/Field";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

export const metadata: Metadata = { title: "Admin · New administrator" };

/**
 * Create an administrator.
 *
 * The role `<select>` only offers roles the creator already holds. That is not
 * decoration: `grantRole` re-checks it server-side, but offering a role the
 * creator cannot grant would produce a form that is guaranteed to fail, which
 * teaches a super admin that the screen is broken. A newly created account
 * starts with no assignment and is unusable until it is granted one — the
 * screen says so rather than implying the new person can already sign in.
 */
export default async function NewAdminPage({
  searchParams
}: {
  searchParams: { error?: string };
}) {
  const actor = await requirePermission("admins.create", "/admin/admins/new");

  // A new account holds nothing yet, so the "not already held" half of the
  // filter is empty by construction. Still asked of `grantableRoles` rather
  // than open-coded, so this screen cannot drift from the staff detail screen's
  // copy of the same rule.
  const grantable = grantableRoles(guardActor(actor), []);

  return (
    <div className="max-w-xl">
      <div className="border-b border-ink/15 pb-6">
        <Link
          href="/admin/admins"
          className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
        >
          &larr; Staff
        </Link>
        <h1 className="mt-3 text-title-sm text-ink">New administrator</h1>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-stone">
          Creates the account and, optionally, gives it one role. The password is hashed before it
          is stored and is never shown again.
        </p>
      </div>

      {searchParams.error ? (
        <p className="mt-6 border-l-2 border-danger pl-4 text-[0.9375rem] text-danger">
          {searchParams.error}
        </p>
      ) : null}

      <form action={createAdminAction} className="mt-10 space-y-6">
        <Field label="Name" htmlFor="name">
          <TextInput id="name" name="name" required autoComplete="name" />
        </Field>

        <Field label="Email" htmlFor="email">
          <TextInput id="email" name="email" type="email" required autoComplete="off" />
        </Field>

        <Field
          label="Password"
          htmlFor="password"
          hint="At least 8 characters. Share it out of band, not by email."
        >
          <TextInput
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </Field>

        <Field
          label="Initial role"
          htmlFor="role"
          hint="A new account with no role cannot reach the admin area at all, so grant one straight away."
        >
          <Select id="role" name="role" defaultValue="">
            <option value="">No role yet</option>
            {grantable.map((key) => (
              <option key={key} value={key}>
                {ROLE_LABELS[key]}
              </option>
            ))}
          </Select>
        </Field>

        <div className="flex items-center gap-4 border-t border-ink/15 pt-6">
          <ConfirmSubmitButton
            confirmText="Create this administrator?"
            className="rounded-[3px] bg-ink px-4 py-2 font-mono text-label uppercase tracking-wider text-bone transition-opacity hover:opacity-90"
          >
            Create administrator
          </ConfirmSubmitButton>
          <Link
            href="/admin/admins"
            className="font-mono text-label uppercase tracking-wider text-stone hover:text-ink"
          >
            Cancel
          </Link>
        </div>
      </form>

      {!actorCan(actor, "roles.manage") ? (
        <p className="mt-8 max-w-prose border-t border-ink/15 pt-6 text-meta leading-relaxed text-stone">
          You can create the account but you cannot assign a role, so leave the role empty and ask a
          super admin to grant it. A role you cannot grant is not offered above.
        </p>
      ) : null}
    </div>
  );
}
