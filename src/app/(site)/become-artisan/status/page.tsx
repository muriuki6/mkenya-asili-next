import type { Metadata } from "next";
import { requireUser } from "@/lib/guard";
import { getArtisanApplicationForUser } from "@/lib/queries/artisan-applications";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Application Status | Mkenya Asili"
};

export default async function ApplicationStatusPage({
  searchParams
}: {
  searchParams?: { submitted?: string };
}) {
  const user = await requireUser("/become-artisan/status");
  const application = await getArtisanApplicationForUser(user.id);

  if (!application) {
    return (
      <Container className="py-12">
        <h1 className="sr-only">Application status</h1>
        <EmptyState
          title="No application found"
          body="You haven't submitted an artisan application yet."
          action={
            <Link href="/become-artisan" className="text-brand underline underline-offset-4">
              Start your application
            </Link>
          }
        />
      </Container>
    );
  }

  const statusColors: Record<string, string> = {
    DRAFT: "bg-gray-100 text-gray-800",
    SUBMITTED: "bg-blue-100 text-blue-800",
    UNDER_REVIEW: "bg-yellow-100 text-yellow-800",
    CHANGES_REQUESTED: "bg-orange-100 text-orange-800",
    APPROVED: "bg-green-100 text-green-800",
    REJECTED: "bg-red-100 text-red-800",
    WITHDRAWN: "bg-gray-100 text-gray-800"
  };

  return (
    <Container className="py-12 max-w-3xl">
      <header className="mb-8">
        <h1 className="font-display text-3xl">Application Status</h1>
        <p className="mt-2 text-stone">
          Track the progress of your artisan application
        </p>
      </header>

      {searchParams?.submitted === "1" && application.status === "SUBMITTED" && (
        <p role="status" className="mb-5 rounded-[14px] border border-brand/20 bg-brand-tint/40 px-4 py-3 text-[0.9375rem] text-ink">
          <span className="font-semibold">Application submitted.</span> Thank you. We will review it, and every
          update will appear on this page.
        </p>
      )}
      {application.status === "DRAFT" && (
        <p className="mb-5 rounded-[14px] border border-ink/15 bg-white px-4 py-3 text-[0.9375rem] text-ink">
          This application is saved but has not been submitted yet.{" "}
          <Link href="/become-artisan" className="font-medium text-brand-deep underline underline-offset-4">
            Submit it now
          </Link>
          .
        </p>
      )}

      <div className="rounded-[1.5rem] bg-white p-6 ring-1 ring-brand/10 shadow-[0_30px_70px_-40px_rgb(var(--hair-rgb)/0.55)] sm:p-8">
        <div className="mb-6">
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
              statusColors[application.status]
            }`}
          >
            {application.status.replace(/_/g, " ")}
          </span>
        </div>

        {application.submittedAt && application.status !== "DRAFT" && (
          <div className="mb-4">
            <p className="text-sm text-stone">Submitted</p>
            <p className="text-sm">
              {new Date(application.submittedAt).toLocaleDateString()}
            </p>
          </div>
        )}

        {application.reviewNotes && (
          <div className="mb-4">
            <p className="text-sm text-stone">Review Notes</p>
            <p className="text-sm whitespace-pre-wrap">{application.reviewNotes}</p>
          </div>
        )}

        {application.rejectionReason && (
          <div className="mb-4">
            <p className="text-sm text-stone">Rejection Reason</p>
            <p className="text-sm whitespace-pre-wrap">{application.rejectionReason}</p>
          </div>
        )}

        {application.changesRequestedReason && (
          <div className="mb-4">
            <p className="text-sm text-stone">Changes Requested</p>
            <p className="text-sm whitespace-pre-wrap">{application.changesRequestedReason}</p>
          </div>
        )}

        {application.status === "CHANGES_REQUESTED" && (
          <Link
            href="/become-artisan"
            className="mt-4 inline-block text-sm text-brand underline underline-offset-4"
          >
            Update your application
          </Link>
        )}
      </div>
    </Container>
  );
}
