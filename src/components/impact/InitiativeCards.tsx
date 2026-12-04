import Link from "next/link";
import { Arrow } from "@/components/ui/SectionHeader";
import { initiativeFocus, type Focus } from "@/lib/impact-focus";
import { formatDate, formatUSD } from "@/lib/money";

export type InitiativeCard = {
  id: string;
  title: string;
  description: string;
  partner: string;
  status: string;
  targetDate: Date;
  amountUSD: number;
  communityName: string;
  communitySlug: string;
};

/**
 * One mark per kind of work, drawn inline on a 24 grid in `currentColor`. The
 * kind is read from the initiative's own title and description (see
 * `initiativeFocus`), so an unrecognised initiative simply gets the general mark.
 */
function FocusGlyph({ focus, size }: { focus: Focus; size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="flex-none"
    >
      {focus === "education" && (
        <>
          <path d="M2.500 9 12 4.500 21.500 9 12 13.500Z" />
          <path d="M6.500 11.200V16c0 1.400 2.500 3 5.500 3s5.500-1.600 5.500-3v-4.800" />
          <path d="M21.500 9v5" />
        </>
      )}
      {focus === "health" && (
        <>
          <rect x="3.500" y="3.500" width="17" height="17" rx="5" />
          <path d="M12 8v8M8 12h8" />
        </>
      )}
      {focus === "skills" && (
        <>
          <circle cx="9" cy="8.500" r="3" />
          <path d="M3.500 19c0-3 2.500-5 5.500-5s5.500 2 5.500 5" />
          <circle cx="17" cy="9.500" r="2.200" />
          <path d="M16.500 14.200c2.500 0 4.200 1.600 4.200 4.300" />
        </>
      )}
      {focus === "materials" && (
        <>
          <path d="M12 3 20.500 7.500v9L12 21 3.500 16.500v-9Z" />
          <path d="M3.500 7.500 12 12l8.500-4.500M12 12v9" />
        </>
      )}
      {focus === "general" && (
        <path d="M12 20s-7.500-4.500-7.500-10A4.300 4.300 0 0 1 12 7.200 4.300 4.300 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10Z" />
      )}
    </svg>
  );
}

/** Eyebrow, serif heading and lede, centred, with the eyebrow flanked by two rules. */
function Intro({ eyebrow, title, lede }: { eyebrow: string; title: React.ReactNode; lede: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
      <p className="eyebrow mb-4 flex items-center justify-center gap-3">
        <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/40 max-[379px]:hidden" />
        <span className="[overflow-wrap:anywhere]">{eyebrow}</span>
        <span aria-hidden="true" className="h-px w-8 flex-none bg-brand/40 max-[379px]:hidden" />
      </p>
      <h2 className="text-title text-balance text-ink [overflow-wrap:anywhere]">{title}</h2>
      <p className="lede mt-3 [overflow-wrap:anywhere]">{lede}</p>
    </div>
  );
}

/** The mockup's thumbnail for each kind of work. `general` has none and keeps the icon tile. */
const THUMBS: Partial<Record<Focus, string>> = {
  education: "/img/ref/thumb-students.webp",
  health: "/img/ref/thumb-clinic.webp",
  skills: "/img/ref/thumb-hands.webp",
  materials: "/img/ref/thumb-baskets.webp"
};

/**
 * The community initiatives as one list of rows: a thumbnail, the title with
 * its status, the description, a monospaced line of place, partner and target
 * date, and the amount at the right. The thumbnail is picked from the kind of
 * work (see `initiativeFocus`); an unrecognised kind gets an icon tile instead.
 * Every word and figure is the initiative's own record.
 */
export function InitiativeCards({
  eyebrow,
  title,
  lede,
  initiatives
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede: React.ReactNode;
  initiatives: InitiativeCard[];
}) {
  return (
    <>
      <Intro eyebrow={eyebrow} title={title} lede={lede} />

      <ul className="mt-6 divide-y divide-ink/10 overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-brand/10 shadow-[0_30px_70px_-40px_rgb(var(--hair-rgb)/0.55)] lg:mt-8">
        {initiatives.map((i) => {
          const focus = initiativeFocus(i.title, i.description);
          const thumb = THUMBS[focus];
          return (
            <li key={i.id} className="grid grid-cols-[84px_minmax(0,1fr)] items-start gap-x-3.5 gap-y-2 p-3.5 sm:grid-cols-[132px_minmax(0,1fr)_auto] sm:items-center sm:gap-x-5 sm:p-4">
              <div className="row-span-2 sm:row-span-1">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb}
                    alt=""
                    width={296}
                    height={176}
                    loading="lazy"
                    className="aspect-[296/176] w-full rounded-xl object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="grid aspect-[296/176] w-full place-items-center rounded-xl bg-brand-tint/50 text-brand"
                  >
                    <FocusGlyph focus={focus} size={34} />
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <h3 className="min-w-0 font-display text-[1.125rem] font-semibold leading-snug text-ink [overflow-wrap:anywhere] sm:text-[1.2rem]">
                    {i.title}
                  </h3>
                  <span className="max-w-full rounded-full bg-brand-tint/60 px-2.5 py-0.5 font-mono text-label uppercase tracking-wider text-brand-deep [overflow-wrap:anywhere]">
                    {i.status}
                  </span>
                </div>
                <p className="mt-1 text-[0.9rem] leading-relaxed text-stone [overflow-wrap:anywhere]">{i.description}</p>
                <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-label uppercase tracking-wider text-stone [overflow-wrap:anywhere]">
                  <span className="text-brand-deep">{i.communityName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{i.partner}</span>
                  <span aria-hidden="true">·</span>
                  <span className="lining-nums">{formatDate(i.targetDate)}</span>
                </p>
              </div>

              <div className="col-start-2 flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:col-start-auto sm:flex-col sm:items-end sm:justify-center sm:gap-2">
                <p className="font-display text-[1.25rem] font-semibold leading-none lining-nums tabular-nums text-ink [overflow-wrap:anywhere]">
                  {formatUSD(i.amountUSD)}
                </p>
                <Link
                  href={`/communities/${i.communitySlug}`}
                  className="hit-link group/link gap-2 text-[0.875rem] font-semibold text-brand hover:text-brand-deep"
                >
                  <span>
                    Learn more<span className="sr-only"> about {i.title} in {i.communityName}</span>
                  </span>
                  <Arrow className="transition-transform duration-300 ease-editorial group-hover/link:translate-x-1" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
