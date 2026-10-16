/**
 * Web addresses, derived from a record's name.
 *
 * The rule that matters: the address of a record that already has one must not
 * move because somebody corrected a comma in its name. Addresses leak — into
 * search results, bookmarks, printed inserts and other people's links — so
 * where a slug is already published, the published value stays and the new name
 * is stored alongside it.
 *
 * `slugify` is therefore only ever applied on create, and `renameSlug` is the
 * conservative alternative for an update: it keeps the existing address unless
 * there is no address yet.
 */

/**
 * Lower-case, ASCII, hyphen-separated.
 *
 * Apostrophes are dropped rather than turned into separators, because
 * `Warrior's Pride` is `warriors-pride` and not `warrior-s-pride` — the second
 * one is what you get from the obvious `[^a-z0-9]` replace, and it silently
 * changes the address of a design that is already linked to from the public
 * site. Any diacritic is reduced to its base letter (`Mũ属ka` aside, `résumé` →
 * `resume`) for the same reason: a slug made of the wrong characters cannot be
 * typed, and cannot be corrected after the fact once it has been published.
 */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    // Combining marks left behind by NFKD decomposition, so é folds to e.
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    // Possessives and contractions: Warrior's -> warriors, don't -> dont.
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * The address to use after a rename.
 *
 * Keeps the current slug whenever the record already has one, so editing a
 * design's story cannot move its address. Returns the freshly derived slug only
 * for a record that has none yet.
 */
export function renameSlug(current: string | null | undefined, name: string): string {
  return current && current.trim().length > 0 ? current : slugify(name);
}
