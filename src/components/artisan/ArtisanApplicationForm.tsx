"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, TextArea } from "@/components/ui/Field";

export default function ArtisanApplicationForm({ user, application }: any) {
  const [loading, setLoading] = useState(false);

  return (
    <form action="/api/artisan/application" method="POST" className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Field label="Full Name" htmlFor="name">
          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={application?.name ?? user?.name ?? ""}
            className="w-full rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Email" htmlFor="email">
          <input
            id="email"
            name="email"
            type="email"
            required
            defaultValue={application?.email ?? user?.email ?? ""}
            className="w-full rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-sm"
          />
        </Field>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Field label="Phone Number" htmlFor="phone">
          <input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={application?.phone ?? ""}
            className="w-full rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-sm"
          />
        </Field>
        <Field label="Location (County/Region)" htmlFor="location">
          <input
            id="location"
            name="location"
            type="text"
            required
            defaultValue={application?.location ?? ""}
            className="w-full rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-sm"
          />
        </Field>
      </div>

      <Field label="Craft Specialty" htmlFor="craftSpecialty">
        <input
          id="craftSpecialty"
          name="craftSpecialty"
          type="text"
          required
          defaultValue={application?.craftSpecialty ?? ""}
          className="w-full rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-sm"
          placeholder="e.g., Beadwork, Pottery, Weaving, Woodcarving"
        />
      </Field>

      <Field label="Biography / Introduction" htmlFor="biography">
        <TextArea
          id="biography"
          name="biography"
          required
          defaultValue={application?.biography ?? ""}
          rows={5}
        />
      </Field>

      <Field label="Description of Products You Create" htmlFor="productDescription">
        <TextArea
          id="productDescription"
          name="productDescription"
          required
          defaultValue={application?.productDescription ?? ""}
          rows={5}
        />
      </Field>

      <Field label="Community Affiliation (if applicable)" htmlFor="communityAffiliation">
        <input
          id="communityAffiliation"
          name="communityAffiliation"
          type="text"
          defaultValue={application?.communityAffiliation ?? ""}
          className="w-full rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-sm"
        />
      </Field>

      <Field label="Website or Social Links (optional)" htmlFor="website">
        <input
          id="website"
          name="website"
          type="url"
          defaultValue={application?.website ?? ""}
          className="w-full rounded-[3px] border border-ink/20 bg-bone px-3 py-2 text-sm"
          placeholder="https://example.com"
        />
      </Field>

      <div className="pt-4">
        <Button type="submit" onClick={() => setLoading(true)} disabled={loading}>
          {loading ? "Saving..." : application?.status === "DRAFT" ? "Update Draft" : "Submit Application"}
        </Button>
      </div>
    </form>
  );
}
