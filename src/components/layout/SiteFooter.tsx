import Link from "next/link";
import { FOOTER_NAV } from "@/lib/nav";
import { Seal, Wordmark } from "@/components/ui/Seal";
import { CookieSettingsButton } from "@/components/consent/ConsentBanner";
import { hasContactDetails } from "@/lib/site";

/**
 * The footer carries three jobs: the way back into every section, the standing of
 * the platform, and the photography credits — the site leans on openly licensed
 * images, so attribution has to be reachable from every page rather than buried.
 */
export default function SiteFooter() {
  return (
    <footer className="site-footer relative isolate grain bg-ink text-bone on-dark">
      <div className="shell section-y-tight">
        <div className="grid gap-10 sm:grid-cols-2 sm:gap-12 lg:grid-cols-[1.4fr_1fr_1fr] lg:gap-16">
          <div className="max-w-md sm:col-span-2 lg:col-span-1">
            <Wordmark tone="dark" />
            <p className="mt-6 text-[0.9375rem] leading-relaxed text-bone/65">
              A Kenyan cultural commerce, storytelling and community-impact platform. Every piece is
              one-off, carries a digital passport, and reports where its money lands.
            </p>
            <Link
              href="/shop"
              className="hit-link mt-7 gap-2.5 font-mono text-label uppercase tracking-wider text-brand transition-colors hover:text-brand-tint"
            >
              <Seal size={18} tone="dark" />
              Browse the collection
            </Link>
          </div>

          {FOOTER_NAV.map((group) => (
            <nav key={group.heading} aria-label={group.heading}>
              <h2 className="font-mono text-label uppercase tracking-wider text-brand-tint">{group.heading}</h2>
              <ul className="mt-4">
                {group.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link
                      href={l.href}
                      className="text-[0.9375rem] text-bone/70 transition-colors duration-200 hover:text-bone"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-bone/15 pt-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl space-y-2">
            <p className="font-mono text-label uppercase tracking-wider text-bone/60">
              Documented provenance
            </p>
            <p className="text-meta leading-relaxed text-bone/55">
              Every piece, maker, community and figure published here is drawn from our own records
              and reported as it stands. Photographs are openly licensed and credited on the{" "}
              <Link href="/credits" className="hit-inline text-bone underline underline-offset-4 hover:text-brand">
                photography credits
              </Link>{" "}
              page; they document Kenyan places and living craft, and never stand in as portraits of
              the named makers.
            </p>
          </div>
          <div className="font-mono text-label uppercase tracking-wider text-bone/60 sm:text-right">
            <nav aria-label="Legal" className="mb-3 flex flex-wrap gap-x-5 gap-y-2 sm:justify-end">
              <Link href="/privacy" className="hover:text-bone">Privacy</Link>
              <Link href="/terms" className="hover:text-bone">Terms</Link>
              <Link href="/cookies" className="hover:text-bone">Cookies</Link>
              {hasContactDetails && <Link href="/contact" className="hover:text-bone">Contact</Link>}
              <CookieSettingsButton className="uppercase tracking-wider hover:text-bone" />
            </nav>
            <p>Nairobi · Kenya<span className="mt-1 block">© {new Date().getFullYear()} Mkenya Asili</span></p>
          </div>
        </div>
      </div>
    </footer>
  );
}
