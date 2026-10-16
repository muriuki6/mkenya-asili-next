import type { Metadata } from "next";
import { requireUser } from "@/lib/guard";
import { getArtisanApplicationForUser } from "@/lib/queries/artisan-applications";
import ArtisanApplicationForm from "@/components/artisan/ArtisanApplicationForm";
import { Container } from "@/components/ui/Container";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Become an Artisan | Mkenya Asili"
};

export default async function BecomeArtisanPage() {
  const user = await requireUser("/become-artisan");
  const application = await getArtisanApplicationForUser(user.id);

  return (
    <Container className="py-12 max-w-4xl">
      <header className="mb-8">
        <h1 className="font-display text-3xl">Become an Artisan</h1>
        <p className="mt-2 text-stone">
          Share your craft with the world. Apply to showcase and sell your work
          through MKENYA ASILI.
        </p>
        {application && (
          <div className="mt-4 rounded-[3px] border border-ink/15 bg-bone p-4">
            <p className="text-sm">
              You have an existing application with status:{" "}
              <span className="font-medium">{application.status}</span>
            </p>
            <Link
              href="/become-artisan/status"
              className="mt-2 inline-block text-sm text-brand underline underline-offset-4"
            >
              View application status
            </Link>
          </div>
        )}
      </header>
      <ArtisanApplicationForm user={user} application={application} />
    </Container>
  );
}
