import Link from "next/link";
import clsx from "clsx";
import { Photo } from "@/components/media/Photo";
import { COMMUNITY_PHOTOS } from "@/lib/media";
import { ArrowMark, GroupMark, PinMark } from "@/components/communities/CommunityMarks";

export type CommunityCardData = {
  id: string;
  slug: string;
  name: string;
  county: string;
  status: string;
  summary: string;
};

/**
 * One community, as a white rounded card: photograph, name and status, county,
 * a short description, then the makers recorded for it. Only active
 * communities have a page to open, so only they link; a community documented
 * for later is shown but not linked, exactly as before.
 */
export function CommunityCard({ community, makers }: { community: CommunityCardData; makers: number }) {
  const isActive = community.status === "ACTIVE";
  const photoKey = COMMUNITY_PHOTOS[community.slug];

  const inner = (
    <>
      <div className={clsx("media aspect-[4/3] overflow-hidden", !isActive && "opacity-80 saturate-[0.7]")}>
        <Photo name={photoKey ?? "hero-savanna"} ratio="land" zoom sizes="(min-width: 1280px) 23vw, (min-width: 640px) 45vw, 92vw" />
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <h3 className="min-w-0 [overflow-wrap:anywhere] font-display text-[1.35rem] font-semibold leading-tight text-ink transition-colors duration-200 group-hover:text-brand">
            {community.name}
          </h3>
          <span
            className={clsx(
              "flex-none rounded-full px-3 py-1 font-mono text-[0.75rem] font-semibold uppercase tracking-[0.1em]",
              isActive ? "bg-[#def3e5] text-[#1c6b3a]" : "bg-brand-tint text-brand-deep"
            )}
          >
            {isActive ? "Active" : "Upcoming"}
          </span>
        </div>

        <p className="mt-2.5 flex items-center gap-1.5 text-[0.875rem] text-stone">
          <PinMark size={16} className="text-brand" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{community.county}</span>
        </p>
        <p className="mt-3 line-clamp-4 flex-1 [overflow-wrap:anywhere] text-[0.9375rem] leading-relaxed text-stone">
          {community.summary}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-ink/10 pt-4 text-[0.875rem]">
          <span className="inline-flex items-center gap-2 text-stone">
            <GroupMark size={18} className="text-brand" />
            <span>
              <span className="tabular-nums">{makers}</span> {makers === 1 ? "maker" : "makers"}
            </span>
          </span>
          <span className={clsx("inline-flex items-center gap-1.5 font-semibold text-brand", !isActive && "text-brand/80")}>
            {isActive ? "View community" : "Documented for later"}
            {isActive && <ArrowMark size={16} />}
          </span>
        </div>
      </div>
    </>
  );

  const shell =
    "flex h-full flex-col overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-brand/10 shadow-[0_26px_56px_-36px_rgb(var(--hair-rgb)/0.5)] transition-[transform,box-shadow] duration-300 ease-editorial";
  return (
    <li className="min-w-0">
      {isActive ? (
        <Link
          href={`/communities/${community.slug}`}
          className={clsx(shell, "group hover:-translate-y-1 hover:shadow-[0_32px_60px_-34px_rgb(var(--hair-rgb)/0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:hover:translate-y-0")}
        >
          {inner}
        </Link>
      ) : (
        <div className={shell}>{inner}</div>
      )}
    </li>
  );
}
