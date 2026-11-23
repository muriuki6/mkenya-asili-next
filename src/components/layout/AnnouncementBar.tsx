import Link from "next/link";

/**
 * The slim maroon strip above the bar. It is the first thing in the page, not a
 * fixed layer: it scrolls away, and only the bar stays.
 *
 * What it says is either the promotion an admin has set (Settings, `promo.text`
 * and `promo.href`) or things the site really does. It never states a discount,
 * a delivery time or an offer that is not in the settings.
 */
export function AnnouncementBar({ promo }: { promo?: { text: string; href?: string } | null }) {
  return (
    <div className="flex h-[var(--strip-h)] items-center overflow-hidden bg-[#4a1219] text-[#f4e3dc]">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-center gap-6 px-4 font-mono text-[0.75rem] uppercase tracking-[0.1em] sm:justify-between sm:px-6 sm:tracking-[0.13em] lg:px-10">
        {promo?.text ? (
          <p className="mx-auto truncate text-center">
            {promo.href ? (
              <Link href={promo.href} className="underline-offset-4 hover:underline">
                {promo.text}
              </Link>
            ) : (
              promo.text
            )}
          </p>
        ) : (
          <>
            <p className="truncate max-sm:hidden">
              Authentic Kenyan crafts <span aria-hidden="true">·</span> Empowering communities
              <span className="max-xl:hidden">
                {" "}
                <span aria-hidden="true">·</span> Preserving our heritage
              </span>
            </p>
            <p className="min-w-0 truncate max-sm:text-center sm:shrink-0 md:block">Every piece carries a digital passport</p>
          </>
        )}
      </div>
    </div>
  );
}
