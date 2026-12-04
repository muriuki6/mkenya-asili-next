import { BUSINESS, SOCIAL } from "@/lib/site";

/**
 * "Stay connected": round icon links to the ways of reaching the business that
 * are actually configured (see `lib/site.ts`). Nothing is invented — a channel
 * with no address set is not drawn, and with none set the whole column is
 * omitted by the footer.
 */

const svg = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false
};

const GLYPH = {
  email: (
    <svg {...svg}>
      <rect x="3.500" y="5.500" width="17" height="13" rx="2.200" />
      <path d="m4 7.500 8 6 8-6" />
    </svg>
  ),
  phone: (
    <svg {...svg}>
      <path d="M6.500 4h3l1.500 4-2 1.300a11 11 0 0 0 5.700 5.700L16 13l4 1.500v3a2 2 0 0 1-2.200 2A15 15 0 0 1 4.500 6.200 2 2 0 0 1 6.500 4Z" />
    </svg>
  ),
  whatsapp: (
    <svg {...svg}>
      <path d="M4 20l1.200-4A8 8 0 1 1 8.200 18.900L4 20Z" />
      <path d="M9.200 8.800c.3 2.700 2.300 4.700 5 5l1.100-1.300-1.800-1-.8.600a3.500 3.500 0 0 1-1.700-1.700l.6-.8-1-1.800-1.400 1Z" />
    </svg>
  ),
  instagram: (
    <svg {...svg}>
      <rect x="4" y="4" width="16" height="16" rx="4.500" />
      <circle cx="12" cy="12" r="3.700" />
      <circle cx="16.800" cy="7.200" r=".6" fill="currentColor" />
    </svg>
  ),
  facebook: (
    <svg {...svg}>
      <path d="M14 21v-7.500h2.600l.5-3H14V8.700c0-.9.4-1.600 1.700-1.600H17V4.400A15 15 0 0 0 15 4.300c-2.300 0-3.800 1.400-3.800 3.900v2.300H8.700v3h2.500V21" />
    </svg>
  ),
  x: (
    <svg {...svg}>
      <path d="M4.500 4.500 19.500 19.500M19.200 4.500 13.400 11M10.600 13 4.800 19.500" />
    </svg>
  ),
  tiktok: (
    <svg {...svg}>
      <path d="M14 4v10.200a3.600 3.600 0 1 1-3.600-3.600" />
      <path d="M14 4c.3 2.400 1.800 3.900 4.200 4.100" />
    </svg>
  ),
  youtube: (
    <svg {...svg}>
      <rect x="3" y="6" width="18" height="12" rx="3.500" />
      <path d="m10.400 9.500 4.200 2.500-4.200 2.500Z" fill="currentColor" />
    </svg>
  )
} as const;

type Channel = { key: keyof typeof GLYPH; label: string; href: string; external: boolean };

export function footerChannels(): Channel[] {
  const out: Channel[] = [];
  const wa = BUSINESS.whatsapp?.replace(/[^\d]/g, "");
  if (BUSINESS.email) out.push({ key: "email", label: "Email us", href: `mailto:${BUSINESS.email}`, external: false });
  if (BUSINESS.phone) out.push({ key: "phone", label: "Call us", href: `tel:${BUSINESS.phone.replace(/[^\d+]/g, "")}`, external: false });
  if (wa) out.push({ key: "whatsapp", label: "WhatsApp", href: `https://wa.me/${wa}`, external: true });
  if (SOCIAL.instagram) out.push({ key: "instagram", label: "Instagram", href: SOCIAL.instagram, external: true });
  if (SOCIAL.facebook) out.push({ key: "facebook", label: "Facebook", href: SOCIAL.facebook, external: true });
  if (SOCIAL.x) out.push({ key: "x", label: "X", href: SOCIAL.x, external: true });
  if (SOCIAL.tiktok) out.push({ key: "tiktok", label: "TikTok", href: SOCIAL.tiktok, external: true });
  if (SOCIAL.youtube) out.push({ key: "youtube", label: "YouTube", href: SOCIAL.youtube, external: true });
  return out;
}

export default function FooterContact({ channels }: { channels: Channel[] }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-2.5">
      {channels.map((c) => (
        <li key={c.key}>
          <a
            href={c.href}
            aria-label={c.label}
            title={c.label}
            {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="grid h-11 w-11 place-items-center rounded-full text-bone/80 ring-1 ring-bone/25 transition-colors duration-200 hover:bg-brand hover:text-white hover:ring-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {GLYPH[c.key]}
          </a>
        </li>
      ))}
    </ul>
  );
}
