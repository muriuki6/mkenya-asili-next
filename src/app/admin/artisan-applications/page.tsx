import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/actor";
import { getApplicationsForAdmin } from "@/lib/queries/artisan-applications";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = { title: "Admin · Artisan Applications" };

export default async function AdminArtisanApplicationsPage({ searchParams }: { searchParams: { status?: string } }) {
  await requirePermission("artisans.view", "/admin/artisan-applications");
  const applications = await getApplicationsForAdmin(searchParams.status as any);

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
    <Container className="py-8">
      <header className="mb-8">
        <h1 className="font-display text-3xl">Artisan Applications</h1>
        <p className="mt-2 text-stone">Review and manage artisan applications</p>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-ink/25">
              <th className="py-3 pr-6 font-mono text-xs uppercase tracking-wider text-stone">Applicant</th>
              <th className="py-3 pr-6 font-mono text-xs uppercase tracking-wider text-stone">Craft</th>
              <th className="py-3 pr-6 font-mono text-xs uppercase tracking-wider text-stone">Location</th>
              <th className="py-3 pr-6 font-mono text-xs uppercase tracking-wider text-stone">Status</th>
              <th className="py-3 pr-6"></th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app.id} className="border-b border-ink/12">
                <td className="py-4 pr-6">
                  <p className="font-medium">{app.name}</p>
                  <p className="text-sm text-stone">{app.email}</p>
                </td>
                <td className="py-4 pr-6 text-sm">{app.craftSpecialty}</td>
                <td className="py-4 pr-6 text-sm">{app.location}</td>
                <td className="py-4 pr-6">
                  <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${statusColors[app.status as keyof typeof statusColors]}`}>
                    {app.status.replace(/_/g, " ")}
                  </span>
                </td>
                <td className="py-4 pr-6 text-right">
                  <Link href={`/admin/artisan-applications/${app.id}`} className="text-sm text-brand underline">
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Container>
  );
}
