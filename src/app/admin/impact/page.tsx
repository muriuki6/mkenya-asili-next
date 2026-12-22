import { parsePage } from "@/lib/pagination";
import type { Metadata } from "next";
import Link from "next/link";
import { listImpactInitiatives } from "@/lib/queries/admin";
import { deleteImpactInitiativeAction } from "@/lib/admin-actions/impact";
import { Chip } from "@/components/ui/SectionHeader";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/Button";
import { formatUSD, formatDate } from "@/lib/money";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";
import { requirePermission } from "@/lib/admin/actor";

export const metadata: Metadata = { title: "Admin · Impact initiatives" };

const STATUS_TONE = { PLANNING: "ink", ACTIVE: "brand", COMPLETE: "neutral" } as const;

export default async function AdminImpactPage({
  searchParams
}: {
  searchParams: { page?: string };
}) {
  await requirePermission("impact.view", "/admin/impact");
  const page = parsePage(searchParams.page);
  const { rows, totalPages } = await listImpactInitiatives(page);

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-ink/15 pb-6">
        <div>
          <h1 className="text-title-sm text-ink">Impact initiatives</h1>
          <p className="mt-2 max-w-prose text-[0.9375rem] leading-relaxed text-stone">
            These are published verbatim on the public impact page, as the community share being
            spent.
          </p>
        </div>
        <LinkButton href="/admin/impact/new">New initiative</LinkButton>
      </div>

      {rows.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No initiatives recorded"
            body="Add one to show where the ring-fenced community share is going."
            action={<LinkButton href="/admin/impact/new">New initiative</LinkButton>}
          />
        </div>
      ) : (
        <ul className="mt-10 border-t border-ink/15">
          {rows.map((i) => (
            <li
              key={i.id}
              className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 border-b border-ink/15 py-6"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-[1.15rem] text-ink">{i.title}</h2>
                  <Chip tone={STATUS_TONE[i.status] ?? "quiet"}>{i.status}</Chip>
                </div>
                <p className="mt-2 font-mono text-label uppercase tracking-wider text-stone">
                  {i.communityName} &middot; target {formatDate(i.targetDate)}
                </p>
              </div>

              <p className="font-display text-[1.15rem] tabular-nums text-ink">
                {formatUSD(i.amountUSD)}
              </p>

              <div className="flex items-center gap-5">
                <Link
                  href={`/admin/impact/${i.id}/edit`}
                  className="hit-link font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-ink"
                >
                  Edit
                </Link>
                <form action={deleteImpactInitiativeAction}>
                  <input type="hidden" name="id" value={i.id} />
                  <ConfirmSubmitButton
                    confirmText={`Delete "${i.title}"? This removes it from the public impact page and cannot be undone.`}
                  >
                    Delete
                  </ConfirmSubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pagination page={page} totalPages={totalPages} basePath="/admin/impact" />
    </div>
  );
}
