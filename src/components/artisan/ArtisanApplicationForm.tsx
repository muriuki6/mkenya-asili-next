"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { CRAFT_SPECIALTIES, KENYA_COUNTIES } from "@/lib/kenya-options";
import { FormLine, ResetLine, SendLine } from "@/components/artisan/ArtisanGlyphs";

/** The most a biography or a product description can run to. */
const LIMIT = 500;

const control =
  "w-full min-h-[50px] rounded-[14px] border border-ink/15 bg-white px-4 py-2.5 text-base text-ink sm:text-[0.9375rem] " +
  "placeholder:text-stone transition-colors duration-150 hover:border-ink/30 " +
  "focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15";

function Row({
  label,
  htmlFor,
  required,
  children,
  aside
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block [overflow-wrap:anywhere] text-[0.9375rem] font-semibold text-ink">
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-brand">
            *
          </span>
        )}
      </label>
      {children}
      {aside}
    </div>
  );
}

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 8"
      className="pointer-events-none absolute right-4 top-1/2 h-2 w-3 -translate-y-1/2 text-stone"
    >
      <path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A pick-list that also keeps a value the artisan saved earlier, even if it is not on the list. */
function Picker({
  id,
  name,
  required,
  options,
  saved,
  placeholder
}: {
  id: string;
  name: string;
  required?: boolean;
  options: readonly string[];
  saved: string;
  placeholder: string;
}) {
  const extra = saved && !options.includes(saved) ? [saved] : [];
  return (
    <div className="relative">
      <select id={id} name={name} required={required} defaultValue={saved} className={clsx(control, "appearance-none pr-11")}>
        <option value="" disabled>
          {placeholder}
        </option>
        {[...extra, ...options].map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <Chevron />
    </div>
  );
}

export default function ArtisanApplicationForm({ user, application }: any) {
  const [loading, setLoading] = useState(false);

  const saved = {
    name: application?.name ?? user?.name ?? "",
    email: application?.email ?? user?.email ?? "",
    phone: application?.phone ?? "",
    location: application?.location ?? "",
    craftSpecialty: application?.craftSpecialty ?? "",
    biography: application?.biography ?? "",
    productDescription: application?.productDescription ?? "",
    communityAffiliation: application?.communityAffiliation ?? "",
    website: application?.website ?? ""
  };

  // The two long answers are left uncontrolled so the browser's own Reset puts
  // back exactly what was saved; only the character count follows along.
  const [bioLen, setBioLen] = useState<number>(saved.biography.length);
  const [prodLen, setProdLen] = useState<number>(saved.productDescription.length);

  // Coming back to this page with the browser's Back button must not leave the
  // button stuck on "Saving...".
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setLoading(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const counter = (n: number) => (
    <p className="mt-1.5 text-right font-mono text-[0.8125rem] tabular-nums text-stone" aria-hidden="true">
      {n}/{LIMIT}
    </p>
  );

  return (
    <form
      action="/api/artisan/application"
      method="POST"
      className="rounded-[1.75rem] bg-white p-5 shadow-[0_30px_70px_-40px_rgb(var(--hair-rgb)/0.55)] ring-1 ring-brand/10 sm:p-8 lg:p-10"
      onSubmit={() => setLoading(true)}
      onReset={() => {
        setBioLen(saved.biography.length);
        setProdLen(saved.productDescription.length);
      }}
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="grid h-[52px] w-[52px] flex-none place-items-center rounded-full bg-brand text-bone shadow-[0_12px_24px_-12px_rgb(var(--brand-deep-rgb)/0.8)]"
        >
          <FormLine size={26} />
        </span>
        <div className="min-w-0">
          <h2 className="[overflow-wrap:anywhere] font-display text-[1.6rem] font-semibold leading-tight text-ink sm:text-[1.9rem]">
            Application Form
          </h2>
          <span aria-hidden="true" className="mt-2 block h-[3px] w-12 rounded-full bg-brand" />
          <p className="mt-3 text-[0.9375rem] leading-snug text-stone">
            Fill in your details to join the Mkenya Asili artisan community.
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-5">
        <Row label="Full Name" htmlFor="name" required>
          <input
            id="name"
            name="name"
            type="text"
            required
            autoComplete="name"
            defaultValue={saved.name}
            placeholder="Enter your full name"
            className={control}
          />
        </Row>

        <Row label="Email" htmlFor="email" required>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={saved.email}
            placeholder="Enter your email address"
            className={control}
          />
        </Row>

        <Row label="Phone Number" htmlFor="phone" required>
          <input
            id="phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            defaultValue={saved.phone}
            placeholder="e.g. +254 700 000 000"
            className={control}
          />
        </Row>

        <Row label="Location (County/Region)" htmlFor="location" required>
          <Picker
            id="location"
            name="location"
            required
            options={KENYA_COUNTIES}
            saved={saved.location}
            placeholder="Select your county or region"
          />
        </Row>

        <Row label="Craft Specialty" htmlFor="craftSpecialty" required>
          <Picker
            id="craftSpecialty"
            name="craftSpecialty"
            required
            options={CRAFT_SPECIALTIES}
            saved={saved.craftSpecialty}
            placeholder="Select your craft specialty"
          />
        </Row>

        <Row label="Biography / Introduction" htmlFor="biography" required aside={counter(bioLen)}>
          <textarea
            id="biography"
            name="biography"
            required
            rows={5}
            maxLength={LIMIT}
            defaultValue={saved.biography}
            onInput={(e) => setBioLen(e.currentTarget.value.length)}
            placeholder="Tell us about yourself, your journey and your craft"
            className={clsx(control, "min-h-[130px] resize-y py-3 leading-relaxed")}
          />
        </Row>

        <Row label="Description of Products You Create" htmlFor="productDescription" required aside={counter(prodLen)}>
          <textarea
            id="productDescription"
            name="productDescription"
            required
            rows={5}
            maxLength={LIMIT}
            defaultValue={saved.productDescription}
            onInput={(e) => setProdLen(e.currentTarget.value.length)}
            placeholder="Describe the products you make, your materials and your techniques"
            className={clsx(control, "min-h-[130px] resize-y py-3 leading-relaxed")}
          />
        </Row>

        <Row label="Community Affiliation (If Applicable)" htmlFor="communityAffiliation">
          <input
            id="communityAffiliation"
            name="communityAffiliation"
            type="text"
            defaultValue={saved.communityAffiliation}
            placeholder="Which community or group do you belong to?"
            className={control}
          />
        </Row>

        <Row label="Website or Social Links (Optional)" htmlFor="website">
          <input
            id="website"
            name="website"
            type="url"
            inputMode="url"
            defaultValue={saved.website}
            placeholder="https://"
            className={control}
          />
        </Row>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[52px] max-w-full items-center justify-center gap-3 rounded-full bg-brand px-7 py-2 text-[1.0625rem] font-medium text-bone shadow-[0_14px_28px_-14px_rgb(var(--brand-deep-rgb)/0.75)] transition-colors duration-200 hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-70"
        >
          <span className="min-w-0 leading-tight">
            {loading ? "Submitting..." : application?.status === "CHANGES_REQUESTED" ? "Resubmit Application" : "Submit Application"}
          </span>
          <SendLine size={20} />
        </button>
        <button
          type="reset"
          disabled={loading}
          className="inline-flex min-h-[52px] max-w-full items-center justify-center gap-3 rounded-full border-2 border-brand bg-white px-7 py-2 text-[1.0625rem] font-medium text-brand-deep transition-colors duration-200 hover:bg-brand-tint/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="min-w-0 leading-tight">Reset Form</span>
          <ResetLine size={20} />
        </button>
      </div>
    </form>
  );
}
