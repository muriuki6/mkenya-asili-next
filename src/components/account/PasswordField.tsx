"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Field, TextInput } from "@/components/account/SettingsFields";

/**
 * A password input with a show/hide control and, optionally, a live checklist
 * of the rule the server enforces (at least 8 characters). The input keeps its
 * own name and attributes, so the form submits exactly as before.
 */
export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  hint,
  minLength,
  checklist = false
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  hint?: string;
  minLength?: number;
  checklist?: boolean;
}) {
  const [show, setShow] = useState(false);
  const [value, setValue] = useState("");
  const long = value.length >= (minLength ?? 8);
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="relative">
        <TextInput
          id={id}
          name={name}
          type={show ? "text" : "password"}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          className="pr-12"
          onChange={(e) => setValue(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={show}
          title={show ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-stone transition-colors hover:text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Icon name={show ? "eyeOff" : "eye"} />
        </button>
      </div>
      {checklist && (
        <p className={`mt-2 flex items-center gap-2 text-meta ${long ? "text-brand-deep" : "text-stone"}`} aria-live="polite">
          <Icon name={long ? "circleCheck" : "dot"} size={14} />
          {long ? "Long enough" : `Use at least ${minLength ?? 8} characters`}
        </p>
      )}
    </Field>
  );
}
