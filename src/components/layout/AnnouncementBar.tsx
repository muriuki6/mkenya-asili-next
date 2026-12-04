import Link from "next/link";

/**
 * The slim red strip above the bar. It is the first thing in the page, not a
 * fixed layer: it scrolls away, and only the bar stays.
 *
 * What it says is either the promotion an admin has set (Settings, `promo.text`
 * and `promo.href`) or one thing the site really does: every piece carries a
 * digital passport, with a way to look one up. It never states a discount, a
 * delivery time or an offer that is not in the settings.
 */
function Shield() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" className="flex-none">
      <path d="M12 2.800 4.500 5.700v5.600c0 4.600 3.100 8.500 7.500 9.900 4.400-1.400 7.500-5.300 7.500-9.900V5.700L12 2.800Zm-1.300 12.400-2.900-2.900 1.200-1.200 1.700 1.700 4-4 1.200 1.200-5.200 5.200Z" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="flex-none transition-transform duration-200 group-hover:translate-x-0.5">
      <path d="M4 12h15m-5-5.500 5.500 5.500-5.500 5.500" />
    </svg>
  );
}

export function AnnouncementBar({ promo }: { promo?: { text: string; href?: string } | null }) {
  const text = promo?.text || "Every piece carries a digital passport";
  const href = promo?.text ? promo.href : "/passports";

  return (
    <div className="flex h-[var(--strip-h)] items-center overflow-hidden bg-brand-deep text-white">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-center px-4 text-[0.875rem] font-medium sm:px-6 lg:px-10">
        {href ? (
          <Link href={href} className="group inline-flex min-w-0 items-center gap-2.5 underline-offset-4 hover:underline">
            <Shield />
            <span className="min-w-0 truncate">{text}</span>
            <Arrow />
          </Link>
        ) : (
          <p className="inline-flex min-w-0 items-center gap-2.5">
            <Shield />
            <span className="min-w-0 truncate">{text}</span>
          </p>
        )}
      </div>
    </div>
  );
}
