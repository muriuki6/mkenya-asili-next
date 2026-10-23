// Photo metadata is generated from src/data/photos.json (fetched from Wikimedia
// Commons). Alt text below is authored by hand and is not metadata-derived.

import photos from "@/data/photos.json";

type RawPhoto = {
  src: string;
  w: number;
  h: number;
  title: string;
  place: string;
  author: string;
  license: string;
  page: string;
};

export type Photo = {
  /** Path under /public. */
  src: string;
  /** Intrinsic pixel size, for aspect-ratio boxes that avoid layout shift. */
  width: number;
  height: number;
  /** Hand-written description of what the photograph actually shows. */
  alt: string;
  /** The place depicted, used for captions. */
  place: string;
  /** Commons file title. */
  title: string;
  author: string;
  license: string;
  /** Commons file description page. */
  page: string;
};

/** Author-written alt text. The key here is the contract for the key set. */
const ALT = {
  "band-nakuru": "Panoramic view across the waters of Lake Nakuru in Kenya.",
  "band-ngong": "The ridgeline of the Ngong Hills south of Nairobi.",
  "comm-baringo": "The sun setting over Lake Baringo in Kenya's Rift Valley.",
  "comm-kajiado": "A Maasai woman addressing a community gathering in Kajiado County, Kenya.",
  "comm-marsabit": "Sunset over the Chalbi desert in Marsabit County, northern Kenya.",
  "comm-narok": "A Maasai homestead in the Amboseli National Park, Kenya.",
  "comm-pokot": "Rainbow over the open grasslands of East Pokot County, Kenya.",
  "comm-samburu": "Samburu warriors in traditional beaded dress at Lake Turkana.",
  "comm-turkana": "A woman weaving a basket on the shore of Lake Turkana at El Molo.",
  "craft-basket": "A woman weaving a basket in Matondoni, on Lamu island.",
  "craft-beadwork": "A Maasai woman wearing elaborate beadwork at a gathering in Kajiado County.",
  "craft-belt": "An elder woman stitching a beaded leather belt on a bowed wooden frame.",
  "craft-bracelet": "A woman stringing beads onto a bracelet, beadwork in progress.",
  "craft-bracelets": "A woman making beaded bracelets at her work.",
  "craft-carving": "A man carving wooden pieces at a curio workshop near Nanyuki, Kenya.",
  "craft-carving-2": "A resident carving furniture in Lamu, Kenya.",
  "craft-cloth": "A folded Maasai cloth, or shuka, showing its woven red pattern.",
  "craft-necklace": "A woman stringing beads onto a necklace, beadwork in progress.",
  "craft-necklaces": "Rows of Maasai beaded necklaces for sale at a market in Nairobi.",
  "hero-city": "Crowded pavement in downtown Nairobi with pedestrians and cars.",
  "hero-coast": "Wide sandy Diani Beach on Kenya's Indian Ocean coast.",
  "hero-mountain": "The snow peaks of Mount Kenya rising above the highland.",
  "hero-portrait": "Portrait of a Kenyan man in traditional dress, photographed in Kenya.",
  "hero-rift": "The Great Rift Valley escarpment seen from a high lookout in Kenya.",
  "hero-savanna": "Wide golden grassland of the Maasai Mara under a high open sky.",
  "landscape-wide": "A tea plantation carpeting the Kericho highlands in western Kenya.",
  "person-fire": "Making fire during a visit to a Maasai village in Amboseli, Kenya.",
  "person-jumping": "Maasai men taking part in a traditional jumping ritual in Kenya.",
  "person-man": "Portrait of a Maasai man at Amboseli, Kenya.",
  "person-village": "Inside a Maasai village in Amboseli National Park, Kenya.",
  "person-woman": "Portrait of a Maasai woman at Amboseli, Kenya.",
  "place-coast-market": "A busy aisle at Mackinnon Market in Mombasa, Kenya.",
  "place-lamu": "A street in Lamu Old Town on the Kenyan coast.",
  "place-lamu-2": "Women walking along a street in Lamu Old Town, Kenya.",
  "place-market": "Stalls and shoppers at Nairobi City Market, Kenya.",
  "place-mombasa": "View from Fort Jesus across the old town of Mombasa, Kenya.",
  "place-nairobi": "Everyday street life in Nairobi, Kenya.",
  "place-nairobi-2": "People walking home along a street in Nairobi, Kenya.",
  "feat-beadwork-set": "Beaded earrings, a layered collar, bangles and a handbag arranged on a rock against the savanna.",
  "hero-sunset-woman": "A woman in a red shuka and layered beadwork looking out over the savanna at sunset.",
  "feat-earrings-wood": "Beaded disc earrings with brass sequin fringe resting on weathered wood beside a red shuka.",
  "feat-earrings-rock": "Red, blue and yellow beaded disc earrings with brass sequins hanging on a sandstone rock.",
  "feat-necklace-bust": "Layered beaded collar necklace with a fringed pendant on a linen bust, beside a carved bowl and a shuka.",
  "feat-necklace-flat": "Layered beaded collar necklace with a brass-sequin fringe laid on a weathered wooden board.",
  "craft-hands-beading": "Hands stitching a small geometric beaded panel in black, white and gold.",
  "portrait-kilimanjaro": "A smiling Maasai woman in layered beadwork and a red striped shuka, with Mount Kilimanjaro behind her.",
  "feat-handbag": "A red, blue and yellow beaded handbag with a black leather flap, on a rock in the savanna.",
  "wild-acacia": "An elephant standing beneath an acacia tree in the Mara North Conservancy.",
  "wild-elephant": "An African bush elephant in the Maasai Mara, Kenya.",
  "wild-flamingo": "Lesser flamingos wading in Lake Nakuru National Park, Kenya.",
  "wild-giraffe": "A reticulated giraffe feeding in Samburu National Reserve, Kenya."
} as const;

export type PhotoKey = keyof typeof ALT;

const RAW = photos as unknown as Record<string, RawPhoto>;

const FALLBACK: PhotoKey = "hero-savanna";

export const PHOTOS: Record<PhotoKey, Photo> = Object.fromEntries(
  (Object.keys(ALT) as PhotoKey[]).map((key) => {
    const r = RAW[key];
    return [
      key,
      {
        src: r.src,
        width: r.w,
        height: r.h,
        alt: ALT[key],
        place: r.place,
        title: r.title,
        author: r.author,
        license: r.license,
        page: r.page
      } satisfies Photo
    ];
  })
) as Record<PhotoKey, Photo>;

export function isPhotoKey(key: string): key is PhotoKey {
  return Object.prototype.hasOwnProperty.call(PHOTOS, key);
}

/**
 * Look up a photograph. Unknown keys fall back to a known-safe landscape shot
 * rather than rendering a broken image.
 */
export function photo(key: string): Photo {
  return isPhotoKey(key) ? PHOTOS[key] : PHOTOS[FALLBACK];
}

/**
 * Documentary photography by community slug, used to illustrate a place and its
 * living craft.
 *
 * These are photographs of the *place*, not portraits of the named artisans in
 * the database. The platform must never present a stock-looking person as a
 * specific documented maker, so these never accompany a maker's name as its
 * likeness — they illustrate the community page, and the maker is named in text.
 */
export const COMMUNITY_PHOTOS: Record<string, PhotoKey> = {
  samburu: "comm-samburu",
  narok: "comm-narok",
  kajiado: "comm-kajiado",
  marsabit: "comm-marsabit",
  baringo: "comm-baringo",
  turkana: "comm-turkana",
  "west-pokot": "comm-pokot"
};

/** Every photograph with its key, for the credits page. */
export function allPhotos(): { key: PhotoKey; photo: Photo }[] {
  return (Object.keys(PHOTOS) as PhotoKey[])
    .map((key) => ({ key, photo: PHOTOS[key] }))
    .sort((a, b) => a.photo.place.localeCompare(b.photo.place));
}
