import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { recordStatus, LINK_LIMIT_NOTE } from "@/lib/passport-status";
import { getCurrentUser } from "@/lib/auth";
import { parseColorway, beadHex } from "@/lib/bead-colors";
import { formatUSD, formatDate } from "@/lib/money";
import { Swatch } from "@/components/ui/Swatch";
import PassportGallery from "@/components/story/PassportGallery";
import { Prose } from "@/components/story/Bits";
import ActivateButton from "@/components/bracelet/ActivateButton";
import { IconNfc, IconCheck, IconArrow, IconUser, IconSpark, IconHeart, IconGift, IconMap, IconShare, IconDoc, IconInfo } from "@/components/story/icons";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code);
}

export default async function PassportHome({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet, images, content: c } = view;
  const itemName = c?.itemName || bracelet.design.name;
  const artisanName = c?.artisanName || bracelet.artisan.name;
  const artisanTitle = c?.artisanTitle || bracelet.artisan.specialization;
  const user = await getCurrentUser();
  const isOwner = Boolean(user && bracelet.ownerId === user.id);
  const st = recordStatus(bracelet.status);
  const colours = parseColorway(bracelet.design.colors);
  const base = `/story/${bracelet.code}`;

  const rows: [string, string][] = [
    ["Bracelet ID", bracelet.code],
    ["Collection", bracelet.collection || "The Collection"],
    ["Edition", `${bracelet.editionNumber} of ${bracelet.editionSize}`],
    ["Origin", `${bracelet.community.county}, Kenya`],
    ["Community", bracelet.community.name],
    ["Registered", formatDate(bracelet.createdAt)]
  ];
  if (bracelet.activatedAt) rows.push(["Activated", formatDate(bracelet.activatedAt)]);
  if (bracelet.material) rows.push(["Materials", bracelet.material]);
  if (bracelet.size) rows.push(["Size", bracelet.size]);
  if (bracelet.dimensions) rows.push(["Dimensions", bracelet.dimensions]);
  if (bracelet.weightGrams) rows.push(["Weight", `${bracelet.weightGrams} g`]);
  rows.push(["Listed price", formatUSD(bracelet.priceUSD)]);

  const tiles = [
    { href: `${base}/artisan`, label: "Your artisan", sub: "The hands behind it", Icon: IconUser },
    { href: `${base}/culture`, label: "The culture", sub: "Pattern and meaning", Icon: IconSpark },
    { href: `${base}/impact`, label: "Your impact", sub: "Where the sale went", Icon: IconHeart },
    { href: `${base}/rewards`, label: "Rewards", sub: "Asili Circle", Icon: IconGift },
    { href: `${base}/map`, label: "Map", sub: "Where pieces travel", Icon: IconMap },
    { href: `${base}/share`, label: "Share", sub: "Tell the story", Icon: IconShare }
  ];

  return (
    <div className="space-y-5">
      {/* ── Welcome ── */}
      <section className="pp-hero pp-rise overflow-hidden rounded-[1.5rem] px-5 pb-6 pt-5 text-white">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 font-mono text-[0.625rem] uppercase tracking-[0.16em]">
          <IconNfc className="h-3.5 w-3.5" /> NFC connected
        </span>
        <h1 className="mt-4 font-display text-[1.9rem] leading-[1.1]">Welcome to your story</h1>
        <p className="mt-2 max-w-sm text-[0.9375rem] leading-relaxed text-white/80">
          {c?.welcomeMessage || "Every piece carries the story of the person who made it and the place it comes from."}
        </p>
      </section>

      {/* ── The piece ── */}
      <section className="pp-card overflow-hidden pp-rise" aria-label="The piece">
        <div className="relative bg-ink">
          {images.length > 0 ? (
            <PassportGallery images={images} fallbackAlt={`${itemName} bracelet`} />
          ) : (
            <div className="grid aspect-[4/5] place-items-center bg-gradient-to-br from-ink-soft to-ink p-6">
              <Swatch colors={bracelet.design.colors} size={240} beads={36} label={`${bracelet.design.name} bead colourway`} />
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
            <span className="rounded-full bg-white/90 px-3 py-1.5 text-[0.75rem] font-semibold text-brand-deep">
              {bracelet.collection || "The Collection"}
            </span>
            <span className="rounded-full bg-ink/80 px-3 py-1.5 font-mono text-[0.6875rem] text-white">{bracelet.code}</span>
          </div>
        </div>
        <div className="p-5">
          <h2 className="font-display text-[1.6rem] leading-tight text-ink">{itemName}</h2>
          {c?.tagline && <p className="mt-1 text-[0.9375rem] italic text-ink/70">{c.tagline}</p>}
          <p className="mt-1 text-[0.9375rem] text-ink/65">
            Edition {bracelet.editionNumber} of {bracelet.editionSize} &middot; {bracelet.community.county}, Kenya
          </p>

          {/* Record status: wording says what is known, never "authentic" on a URL alone. */}
          <div className="mt-4 rounded-2xl border border-ink/10 bg-ivory-dim p-4">
            <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-white"><IconCheck className="h-4 w-4" /></span>
              {st.label}
            </p>
            <p className="mt-2 text-[0.875rem] leading-relaxed text-ink/70">{st.detail}</p>
            <details className="mt-3 text-[0.8125rem] text-ink/65">
              <summary className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 font-medium text-brand-deep">
                <IconInfo className="h-4 w-4" /> What this does and doesn&rsquo;t prove
              </summary>
              <p className="mt-2 leading-relaxed">{LINK_LIMIT_NOTE}</p>
            </details>
          </div>

          {/* Actions that fit the piece's real state */}
          <div className="mt-5 space-y-3">
            {bracelet.status === "SOLD" && isOwner && <ActivateButton braceletId={bracelet.id} />}
            {bracelet.status === "IN_STOCK" && (
              <Link href={`/shop/${bracelet.code}`} className="flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-brand px-6 text-[0.9375rem] font-semibold text-white">
                View in the shop &middot; {formatUSD(bracelet.priceUSD)}
              </Link>
            )}
            {bracelet.status !== "IN_STOCK" && (
              <Link href={`/shop?community=${bracelet.community.slug}`} className="flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-ink/15 px-6 text-[0.9375rem] font-medium text-ink">
                Shop more from {bracelet.community.name}
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ── Details ── */}
      <section className="pp-card p-5" aria-labelledby="det">
        <h2 id="det" className="pp-eyebrow">About this bracelet</h2>
        <dl className="mt-3 divide-y divide-ink/10">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-[0.875rem] text-ink/60">{k}</dt>
              <dd className="text-right text-[0.9375rem] font-medium text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        {colours.length > 0 && (
          <div className="mt-4 border-t border-ink/10 pt-4">
            <p className="text-[0.875rem] text-ink/60">Colours</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {colours.map((c) => (
                <li key={c} className="flex items-center gap-2 rounded-full border border-ink/12 bg-white py-1.5 pl-1.5 pr-3 text-[0.8125rem] capitalize text-ink">
                  <span className="h-5 w-5 rounded-full border border-ink/15" style={{ backgroundColor: beadHex(c) }} aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.8125rem] text-ink/60">
              What the colours and pattern mean is on the <Link href={`${base}/culture`} className="font-medium text-brand-deep underline">culture page</Link>.
            </p>
          </div>
        )}
      </section>

      {c?.itemDescription && (
        <section className="pp-card p-5" aria-labelledby="about">
          <h2 id="about" className="pp-eyebrow">About this item</h2>
          <div className="mt-3"><Prose>{c.itemDescription}</Prose></div>
        </section>
      )}
      {c?.careInstructions && (
        <section className="pp-card p-5" aria-labelledby="care">
          <h2 id="care" className="pp-eyebrow">Care</h2>
          <div className="mt-3"><Prose>{c.careInstructions}</Prose></div>
        </section>
      )}

      {/* ── Artisan card ── */}
      <section className="pp-card p-5" aria-labelledby="mk">
        <h2 id="mk" className="pp-eyebrow">Handcrafted by</h2>
        <div className="mt-3 flex items-center gap-4">
          <div className="flex-none rounded-2xl bg-ink p-2">
            <Swatch colors={bracelet.design.colors} size={56} beads={18} label="" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-[1.25rem] leading-tight text-ink">{artisanName}</p>
            <p className="text-[0.875rem] text-ink/65">{bracelet.community.name} &middot; {bracelet.community.county}</p>
          </div>
        </div>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/75">{artisanTitle}</p>
        <Link href={`${base}/artisan`} className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-[0.9375rem] font-semibold text-brand-deep">
          Meet {artisanName.split(" ")[0]} <IconArrow className="h-4 w-4" />
        </Link>
      </section>

      {/* ── Explore ── */}
      <section aria-labelledby="ex">
        <h2 id="ex" className="font-display text-[1.35rem] text-brand-deep">Explore your bracelet</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {tiles.map(({ href, label, sub, Icon }) => (
            <li key={href}>
              <Link href={href} className="pp-card flex min-h-[96px] flex-col justify-between p-4 transition-transform active:scale-[0.98]">
                <Icon className="h-6 w-6 text-brand" />
                <span>
                  <span className="block text-[0.9375rem] font-semibold text-ink">{label}</span>
                  <span className="block text-[0.75rem] text-ink/60">{sub}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Documents (issued only once activated) ── */}
      {bracelet.status === "ACTIVATED" && (
        <section className="pp-card p-5" aria-labelledby="docs">
          <h2 id="docs" className="pp-eyebrow">Your documents</h2>
          <ul className="mt-2 divide-y divide-ink/10">
            {[
              { href: `/bracelet/${bracelet.code}`, label: "Ownership record" },
              { href: `/bracelet/${bracelet.code}/certificate`, label: "Certificate" },
              { href: `/bracelet/${bracelet.code}/gift`, label: "Gift story" }
            ].map((d) => (
              <li key={d.href}>
                <Link href={d.href} className="flex min-h-[52px] items-center justify-between gap-3 text-[0.9375rem] text-ink">
                  <span className="flex items-center gap-3"><IconDoc className="h-5 w-5 text-brand" />{d.label}</span>
                  <IconArrow className="h-4 w-4 text-ink/40" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="px-1 text-center text-[0.8125rem] text-ink/55">
        Something not right with this piece?{" "}
        <Link href="/contact" className="font-medium text-brand-deep underline">Tell us</Link>.
      </p>
    </div>
  );
}
