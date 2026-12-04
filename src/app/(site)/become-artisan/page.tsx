import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { getArtisanApplicationForUser } from "@/lib/queries/artisan-applications";
import ArtisanApplicationForm from "@/components/artisan/ArtisanApplicationForm";
import { GlobeLine, GrowthLine, HeritageLine } from "@/components/artisan/ArtisanGlyphs";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "Become an Artisan | Mkenya Asili"
};

const BENEFITS = [
  { Icon: GlobeLine, title: "Reach a Global Audience", text: "Showcase your talent to the world." },
  { Icon: GrowthLine, title: "Grow Your Business", text: "Turn your craft into income." },
  { Icon: HeritageLine, title: "Preserve Heritage", text: "Keep our culture alive." }
];

export default async function BecomeArtisanPage({
  searchParams
}: {
  searchParams?: { error?: string };
}) {
  const user = await requireUser("/become-artisan");
  const application = await getArtisanApplicationForUser(user.id);
  // The form's endpoint sends people back here with ?error= when it cannot
  // read the answers. The wording is fixed here; nothing from the URL is shown.
  const failed = Boolean(searchParams?.error);
  // The form can be sent for a first application, a saved draft, or when changes were requested.
  const canSend = !application || application.status === "DRAFT" || application.status === "CHANGES_REQUESTED";

  return (
    <Container className="py-12 sm:py-16 lg:py-20">
      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <header className="min-w-0 lg:sticky lg:top-28">
          <p className="eyebrow flex items-center gap-4">
            <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/60 max-[379px]:hidden sm:w-12" />
            <span className="min-w-0 [overflow-wrap:anywhere]">Join our creative community</span>
            <span aria-hidden="true" className="h-px min-w-0 flex-1 bg-brand/60 max-[379px]:hidden" />
          </p>

          <h1 className="mt-6 [overflow-wrap:anywhere] font-semibold leading-[0.98]">
            <span className="block text-[clamp(1.9rem,1.3rem+2.4vw,3.2rem)] text-ink">Become an</span>
            <span className="mt-1 block text-[clamp(3.25rem,1.9rem+6.4vw,7rem)] text-brand">Artisan</span>
          </h1>

          <p className="lede mt-6 max-w-md">
            Share your craft with the world. Apply to showcase and sell your work through Mkenya Asili.
          </p>

          <ul className="mt-9 space-y-6">
            {BENEFITS.map(({ Icon, title, text }) => (
              <li key={title} className="flex items-center gap-[18px]">
                <span
                  aria-hidden="true"
                  className="grid h-[60px] w-[60px] flex-none place-items-center rounded-full bg-brand-tint/60 text-brand"
                >
                  <Icon size={28} />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block [overflow-wrap:anywhere] text-[1.0625rem] font-semibold leading-tight text-ink">
                    {title}
                  </b>
                  <span className="mt-1 block [overflow-wrap:anywhere] text-[0.9375rem] leading-snug text-stone">
                    {text}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <span aria-hidden="true" className="mt-9 block h-[3px] w-14 rounded-full bg-brand" />
        </header>

        <div className="min-w-0">
          {failed && (
            <p
              role="alert"
              className="mb-5 rounded-[14px] border border-danger/30 bg-brand-tint/40 px-4 py-3 text-[0.9375rem] text-danger"
            >
              We couldn&rsquo;t read that form. Please check each answer and try again.
            </p>
          )}
          {application && (
            <div className="mb-5 rounded-[14px] bg-white p-4 ring-1 ring-brand/10 shadow-[0_14px_30px_-22px_rgb(var(--hair-rgb)/0.4)]">
              <p className="text-[0.9375rem] text-ink">
                You have an existing application with status:{" "}
                <span className="font-semibold">{application.status.replace(/_/g, " ")}</span>
              </p>
              <Link
                href="/become-artisan/status"
                className="mt-2 inline-block text-[0.9375rem] font-medium text-brand-deep underline underline-offset-4"
              >
                View application status
              </Link>
            </div>
          )}
          {canSend ? (
            <ArtisanApplicationForm user={user} application={application} />
          ) : (
            <p className="rounded-[14px] bg-white p-5 text-[0.9375rem] leading-relaxed text-stone ring-1 ring-brand/10">
              Your application has been received and can&rsquo;t be edited while it is{" "}
              <span className="font-semibold text-ink">{application.status.replace(/_/g, " ").toLowerCase()}</span>. Follow its
              progress on the status page.
            </p>
          )}
        </div>
      </div>
    </Container>
  );
}
