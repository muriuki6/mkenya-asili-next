export type NavMenu = "collection" | "communities" | "impact";
export type NavAccent = "circle" | "passport";

export type NavLink = {
  href: string;
  label: string;
  /** One line explaining the section, shown in the mobile drawer. */
  blurb: string;
  /**
   * Reveals a floating panel over the page on hover or keyboard focus. The
   * label stays a real link to the section — the panel is a way into the
   * section, never a replacement for it.
   */
  menu?: NavMenu;
  /**
   * A small mark set inside the label, for the two entries that are objects in
   * their own right rather than sections of the catalogue.
   */
  accent?: NavAccent;
};

/**
 * The information architecture, in one place.
 *
 * Five items is the ceiling before a primary nav stops being scannable. Order
 * follows the argument the platform makes: the objects, the people and places
 * behind them, the proof of where the money goes, the community of owners, and
 * the passport lookup.
 */
export const PRIMARY_NAV: NavLink[] = [
  {
    href: "/shop",
    label: "The Collection",
    blurb: "One-off pieces, each with a documented maker.",
    menu: "collection"
  },
  {
    href: "/communities",
    label: "Communities",
    blurb: "The Kenyan places and craft traditions behind the work.",
    menu: "communities"
  },
  {
    href: "/impact",
    label: "Impact",
    blurb: "The live ledger — where every shilling lands.",
    menu: "impact"
  },
  {
    href: "/circle",
    label: "Asili Circle",
    blurb: "Belong to the people who carry Kenyan culture.",
    accent: "circle"
  },
  {
    href: "/journal",
    label: "Journal",
    blurb: "Stories, culture, heritage and the people behind the work."
  },
  {
    href: "/passports",
    label: "Passports",
    blurb: "Look up a bracelet and read its story.",
    accent: "passport"
  }
];

export const FOOTER_NAV: { heading: string; links: NavLink[] }[] = [
  {
    heading: "Explore",
    links: [
      { href: "/shop", label: "The Collection", blurb: "" },
      { href: "/communities", label: "Communities", blurb: "" },
      { href: "/impact", label: "Impact ledger", blurb: "" },
      { href: "/circle", label: "Asili Circle", blurb: "" },
      { href: "/journal", label: "Journal", blurb: "" },
      { href: "/passports", label: "Find a passport", blurb: "" },
      { href: "/become-artisan", label: "Become an Artisan", blurb: "" }
    ]
  },
  {
    heading: "Account",
    links: [
      { href: "/account", label: "Overview", blurb: "" },
      { href: "/account/orders", label: "Orders", blurb: "" },
      { href: "/account/notifications", label: "Notifications", blurb: "" },
      { href: "/account/settings", label: "Settings", blurb: "" }
    ]
  }
];
