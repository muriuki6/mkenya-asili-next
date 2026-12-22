/**
 * The header's box.
 *
 * The numbers live in CSS (`--strip-h` and `--bar-h`, set on `html` in
 * `globals.css`) so the bar, the page's reserved space and the anchor offset all
 * read one value. The strip's minimum height accommodates its two-line default
 * message while allowing admin promotions to stay on one line.
 */

/** The bar itself. */
export const BAR_H = "h-[var(--bar-h)]";
