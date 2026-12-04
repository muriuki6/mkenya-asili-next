import Link from "next/link";
import clsx from "clsx";
import { FOOTER_NAV } from "@/lib/nav";
import { Seal, Wordmark } from "@/components/ui/Seal";
import { CookieSettingsButton } from "@/components/consent/ConsentBanner";
import { hasContactDetails } from "@/lib/site";
import FooterLink from "@/components/layout/FooterLink";
import FooterContact, { footerChannels } from "@/components/layout/FooterContact";

/**
 * The footer carries three jobs: the way back into every section, the standing of
 * the platform, and the photography credits — the site leans on openly licensed
 * images, so attribution has to be reachable from every page rather than buried.
 *
 * Layout: the brand, then one column per group of links (each set off by a thin
 * red rule), then "Stay connected" when there is at least one real channel to
 * show. Phones keep the two link columns side by side so the footer stays short.
 */
export default function SiteFooter() {
  const channels = footerChannels();
  const hasChannels = channels.length > 0;

  return (
    <footer className="site-footer relative isolate bg-ink text-bone on-dark">
      <div className="shell py-9 lg:py-11">
        <div
          className={clsx(
            "grid grid-cols-2 gap-x-6 gap-y-8 lg:gap-x-0",
            hasChannels
              ? "lg:grid-cols-[1.35fr_1.15fr_0.85fr_1fr] xl:grid-cols-[1.2fr_1.6fr_0.8fr_1fr]"
              : "lg:grid-cols-[1.5fr_1.2fr_0.9fr] xl:grid-cols-[1.4fr_1.7fr_0.9fr]"
          )}
        >
          <div className="col-span-2 max-w-md lg:col-span-1 lg:pr-10">
            <Wordmark tone="dark" />
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-bone/65">
              A Kenyan cultural commerce, storytelling and community-impact platform. Every piece is
              one-off, carries a digital passport, and reports where its money lands.
            </p>
            <Link
              href="/shop"
              className="hit-link mt-4 gap-2.5 font-mono text-label uppercase tracking-wider text-brand-tint transition-colors hover:text-white"
            >
              <Seal size={18} tone="dark" />
              Browse the collection
            </Link>
          </div>

          {FOOTER_NAV.map((group) => (
            <nav
              key={group.heading}
              aria-label={group.heading}
              className="min-w-0 max-[359px]:col-span-2 lg:border-l lg:border-brand/45 lg:px-8"
            >
              <h2 className="font-mono text-label uppercase tracking-wider text-brand-tint">{group.heading}</h2>
              <ul className={clsx("mt-2 lg:mt-3", group.links.length > 5 && "xl:grid xl:grid-cols-2 xl:gap-x-6")}>
                {group.links.map((l) => (
                  <li key={l.href + l.label} className="lg:[&>a]:!min-h-[40px]">
                    <FooterLink href={l.href} label={l.label} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {hasChannels && (
            <div className="col-span-2 min-w-0 lg:col-span-1 lg:border-l lg:border-brand/45 lg:pl-8">
              <h2 className="font-mono text-label uppercase tracking-wider text-brand-tint">Stay connected</h2>
              <p className="mt-3 text-[0.9375rem] leading-snug text-bone/65">
                Reach us directly, or follow the work as it happens.
              </p>
              <FooterContact channels={channels} />
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col gap-5 border-t border-bone/15 pt-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="max-w-2xl space-y-1.5">
            <p className="font-mono text-label uppercase tracking-wider text-bone/60">Documented provenance</p>
            <p className="text-meta leading-relaxed text-bone/55">
              Every piece, maker, community and figure published here is drawn from our own records
              and reported as it stands. Photographs are openly licensed and credited on the{" "}
              <Link href="/credits" className="hit-inline text-bone underline underline-offset-4 hover:text-brand-tint">
                photography credits
              </Link>{" "}
              page; they document Kenyan places and living craft, and never stand in as portraits of
              the named makers.
            </p>
          </div>
          <div className="font-mono text-label uppercase tracking-wider text-bone/60 lg:text-right">
            <nav
              aria-label="Legal"
              className="mb-2 flex flex-wrap gap-x-5 gap-y-0 lg:justify-end [&>*+*]:sm:border-l [&>*+*]:sm:border-bone/20 [&>*+*]:sm:pl-5"
            >
              <Link href="/privacy" className="hover:text-bone">Privacy</Link>
              <Link href="/terms" className="hover:text-bone">Terms</Link>
              <Link href="/cookies" className="hover:text-bone">Cookies</Link>
              {hasContactDetails && <Link href="/contact" className="hover:text-bone">Contact</Link>}
              <CookieSettingsButton className="uppercase tracking-wider hover:text-bone" />
            </nav>
            <p>
              Nairobi · Kenya <span aria-hidden="true">·</span> © {new Date().getFullYear()} Mkenya Asili
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
