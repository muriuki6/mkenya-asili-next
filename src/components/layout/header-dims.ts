/**
 * The header's box, in one place.
 *
 * The bar is fixed, so its height is load-bearing in three separate places: the
 * bar itself, the top edge of any panel that drops from it, and the padding the
 * page reserves so its first heading is never hidden underneath. Keeping the
 * numbers here is what stops those three from drifting apart.
 */
export const HEADER_H = "h-[64px] lg:h-[76px]";

/** Where a panel dropped from the header has to begin. */
export const HEADER_BOTTOM = "top-[64px] sm:top-[96px] lg:top-[108px]";

/** The space the document reserves for the fixed bar. */
export const HEADER_INSET = "pt-[64px] sm:pt-[96px] lg:pt-[108px]";
