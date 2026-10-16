import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { LinkButton } from "@/components/ui/Button";
import { PRIMARY_NAV } from "@/lib/nav";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <Container className="py-24 lg:py-32">
      <div className="max-w-2xl">
        <p className="eyebrow">404 &middot; No such record</p>

        <h1 className="mt-6 text-display-2 text-ink">This page does not exist.</h1>

        <p className="lede mt-6">
          Most likely the address is mistyped, or a passport code is wrong. Every bracelet has its own
          address, in the form of its code &mdash; six characters, like{" "}
          <span className="font-mono text-ink">MB001</span>.
        </p>

        <div className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
          <LinkButton href="/shop" size="lg">
            Browse the collection
          </LinkButton>
          <LinkButton href="/passports" variant="outline" size="lg">
            Find a passport
          </LinkButton>
        </div>

        <nav aria-label="Main sections" className="mt-16 border-t border-ink/15 pt-8">
          <p className="font-mono text-label uppercase tracking-wider text-stone">
            Or go somewhere real
          </p>
          <ul className="mt-5 grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {PRIMARY_NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="block border-b border-ink/12 py-3 text-[0.9375rem] text-ink transition-colors hover:text-brand"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </Container>
  );
}
