import type { Metadata } from "next";
import Link from "next/link";
import { requireRole } from "@/lib/guard";
import {
  getArtisanProfileForUser,
  getArtisanBracelets,
  getArtisanEarningsTotal
} from "@/lib/queries/artisan-dashboard";
import { updateArtisanProfileAction } from "@/lib/artisan-actions";
import { ProductImage } from "@/components/ui/ProductImage";
import { getPrimaryImageIdsByDesignIds } from "@/lib/queries/design-images";
import { Badge } from "@/components/ui/Badge";
import { Field, TextArea } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatUSD, formatDate } from "@/lib/money";

export const metadata: Metadata = { title: "Artisan dashboard" };

export default async function ArtisanDashboardPage({
  searchParams
}: {
  searchParams: { error?: string; success?: string };
}) {
  const user = await requireRole(["ARTISAN", "ADMIN"], "/artisan/dashboard");
  const data = await getArtisanProfileForUser(user.id);

  if (!data) {
    return (
      <div className="shell py-10">
        <EmptyState
          title="No artisan profile linked to this account"
          body="This account has the Artisan role but isn't linked to an artisan profile. An admin can link one from the admin console."
        />
      </div>
    );
  }

  const { profile, communityName } = data;
  const [bracelets, earnings] = await Promise.all([
    getArtisanBracelets(profile.id),
    getArtisanEarningsTotal(profile.id)
  ]);

  const sold = bracelets.filter((b) => b.status !== "IN_STOCK").length;
  const photos = await getPrimaryImageIdsByDesignIds([...new Set(bracelets.map((b) => b.designId))]);

  return (
    <div className="shell py-10">
      <h1 className="text-3xl font-bold">{profile.name}&rsquo;s dashboard</h1>
      <p className="text-stone mt-1">{communityName} &middot; {profile.specialization}</p>

      <div className="mt-6 grid sm:grid-cols-3 gap-4">
        <div className="rounded-[3px] border border-ink/15 bg-bone p-5">
          <p className="text-xs uppercase tracking-wide text-stone">Pieces made</p>
          <p className="mt-1 text-3xl font-bold">{bracelets.length}</p>
        </div>
        <div className="rounded-[3px] border border-ink/15 bg-bone p-5">
          <p className="text-xs uppercase tracking-wide text-stone">Sold</p>
          <p className="mt-1 text-3xl font-bold">{sold}</p>
        </div>
        <div className="rounded-[3px] border border-ink/15 bg-bone p-5">
          <p className="text-xs uppercase tracking-wide text-stone">Total earned</p>
          <p className="mt-1 text-3xl font-bold">{formatUSD(earnings)}</p>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-xl">Your bracelets</h2>
        {bracelets.length === 0 ? (
          <p className="mt-3 text-sm text-stone">No bracelets registered to you yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-stone border-b border-ink/15">
                  <th className="py-2 pr-4">Bracelet</th>
                  <th className="py-2 pr-4">Design</th>
                  <th className="py-2 pr-4">Edition</th>
                  <th className="py-2 pr-4">Price</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Created</th>
                </tr>
              </thead>
              <tbody>
                {bracelets.map((b) => (
                  <tr key={b.code} className="border-b border-ink/15">
                    <td className="py-3 pr-4">
                      <Link href={`/bracelet/${b.code}`} className="flex items-center gap-2 font-medium hover:text-brand">
                        <ProductImage imageId={photos.get(b.designId)?.id} alt={`${b.designName} design`} placeholderSize="sm" className="h-7 w-7 shrink-0" />
                        {b.code}
                      </Link>
                    </td>
                    <td className="py-3 pr-4">{b.designName}</td>
                    <td className="py-3 pr-4 text-stone">{b.editionNumber}/{b.editionSize}</td>
                    <td className="py-3 pr-4">{formatUSD(b.priceUSD)}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={b.status === "ACTIVATED" ? "brand" : b.status === "SOLD" ? "ink" : "quiet"}>
                        {b.status}
                      </Badge>
                    </td>
                    <td className="py-3 pr-4 text-stone">{formatDate(b.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10 max-w-xl">
        <h2 className="font-display text-xl">Edit your story</h2>
        <p className="text-sm text-stone mt-1">
          This is what buyers see on the passport for every bracelet you
          make.
        </p>

        {searchParams.error && <div className="mt-4"><Alert tone="error">{searchParams.error}</Alert></div>}
        {searchParams.success && <div className="mt-4"><Alert tone="success">Saved.</Alert></div>}

        <form action={updateArtisanProfileAction} className="mt-4 space-y-4">
          <Field label="Biography" htmlFor="bio">
            <TextArea id="bio" name="bio" required defaultValue={profile.bio} />
          </Field>
          <Field label="Craft history" htmlFor="craftHistory">
            <TextArea id="craftHistory" name="craftHistory" required defaultValue={profile.craftHistory} />
          </Field>
          <Field label="Quote" htmlFor="quote" hint="Shown as a pull-quote on your passport pages.">
            <TextArea id="quote" name="quote" required defaultValue={profile.quote} />
          </Field>
          <button type="submit" className="min-h-[46px] px-5 rounded-full bg-brand text-bone text-sm font-semibold">
            Save changes
          </button>
        </form>
      </section>
    </div>
  );
}
