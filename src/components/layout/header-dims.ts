/**
 * The header's box.
 *
 * The numbers live in CSS (`--strip-h` and `--bar-h`, set on `html` in
 * `globals.css`) so the bar, the page's reserved space and the anchor offset all
 * read one value. The strip has a fixed height and never wraps (its text is cut
 * with an ellipsis instead), so the value is always true.
 */

/** The bar itself. */
export const BAR_H = "h-[var(--bar-h)]";
