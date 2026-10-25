import Link from "next/link";
import { notFound } from "next/navigation";
import { getPassportView } from "@/lib/queries/passport-view";
import { passportMetadata } from "@/lib/passport-meta";
import { recordStatus, LINK_LIMIT_NOTE } from "@/lib/passport-status";
import { getCurrentUser } from "@/lib/auth";
import { parseColorway, beadHex } from "@/lib/bead-colors";
import { formatUSD, formatDate } from "@/lib/money";
import { pick, parseImageUrl } from "@/lib/story-content";
import { ProductImage } from "@/components/ui/ProductImage";
import StoryHeroGallery from "@/components/story/StoryHeroGallery";
import { Portrait, IconTile, Caption, Heading, Body, GradBlock } from "@/components/story/Bits";
import ActivateButton from "@/components/bracelet/ActivateButton";
import {
  IconPhone, IconCheck, IconChevron, IconUser, IconSpark, IconHeart, IconGift, IconMap, IconShare,
  IconShield, IconBook, IconBox, IconInfo
} from "@/components/story/icons";

export function generateMetadata({ params }: { params: { code: string } }) {
  return passportMetadata(params.code);
}

const STEPS = ["The Person", "The Community", "The Craft", "The Culture", "The Story", "The Product", "The Impact"];

export default async function StoryHome({ params }: { params: { code: string } }) {
  const view = await getPassportView(params.code);
  if (!view) notFound();
  const { bracelet, images, content: c } = view;
  const itemName = String(pick(c?.itemName, bracelet.design.name));
  const artisanName = String(pick(c?.artisanName, bracelet.artisan.name));
  const photo = parseImageUrl(c?.artisanPhotoUrl);
  const user = await getCurrentUser();
  const isOwner = Boolean(user && bracelet.ownerId === user.id);
  const st = recordStatus(bracelet.status);
  const colours = parseColorway(bracelet.design.colors);
  const base = `/story/${bracelet.code}`;
  const collection = bracelet.collection || "The Collection";
  const collectionLabel = /collection/i.test(collection) ? collection : `${collection} Collection`;
  const statusWord = bracelet.status === "IN_STOCK" ? "Available" : "Registered";

  const more: [string, string][] = [
    ["Edition", `${bracelet.editionNumber} of ${bracelet.editionSize}`],
    ["Community", `${bracelet.community.name}, ${bracelet.community.county}`],
    ["Registered", formatDate(bracelet.createdAt)]
  ];
  if (bracelet.activatedAt) more.push(["Activated", formatDate(bracelet.activatedAt)]);
  if (bracelet.material) more.push(["Materials", bracelet.material]);
  if (bracelet.size) more.push(["Size", bracelet.size]);
  if (bracelet.dimensions) more.push(["Dimensions", bracelet.dimensions]);
  if (bracelet.weightGrams) more.push(["Weight", `${bracelet.weightGrams} g`]);

  const tiles = [
    { href: `${base}/artisan`, label: "Meet the Artisan", sub: "Discover your maker", tone: "orange", Icon: IconUser },
    { href: `${base}/culture`, label: "Discover Culture", sub: "Colour & pattern meaning", tone: "purple", Icon: IconSpark },
    { href: `${base}/impact`, label: "Community Impact", sub: "How you help", tone: "red", Icon: IconHeart },
    { href: `${base}/rewards`, label: "Your Rewards", sub: "Points & benefits", tone: "green", Icon: IconGift },
    { href: `${base}/map`, label: "Worn Worldwide", sub: "From Kenya to the world", tone: "blue", Icon: IconMap },
    { href: `${base}/share`, label: "Share Your Story", sub: "Inspire others", tone: "pink", Icon: IconShare }
  ] as const;

  const docs = [
    { href: `${base}/certificate`, label: "Certificate", sub: "Issued on activation", Icon: IconShield },
    { href: `${base}/passport`, label: "Passport", sub: "Bracelet identity", Icon: IconBook },
    { href: `/bracelet/${bracelet.code}/gift`, label: "Gift Story", sub: "Gift experience", Icon: IconBox }
  ];

  const overlay = (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[9.5px] font-semibold uppercase tracking-[0.22em] text-sp-gold">{collectionLabel}</p>
        <p className="mt-1 font-display text-[22px] leading-tight text-white">{itemName}</p>
        <p className="mt-0.5 text-[10.5px] text-white/75">Edition {bracelet.editionNumber} of {bracelet.editionSize}</p>
      </div>
      <span className="inline-flex flex-none items-center gap-1 rounded-full bg-green-500 px-2.5 py-1 text-[10px] font-semibold text-white">
        <IconCheck className="h-3 w-3" strokeWidth={2.5} />
        {statusWord}
      </span>
    </div>
  );

  return (
    <div className="min-h-[100vh] bg-[#fcfcfa] pb-24">
      {/* ── Red welcome header ── */}
      <header className="sp-grad relative overflow-hidden px-4 pb-[4.5rem] pt-6 text-center text-white">
        <span aria-hidden="true" className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-white/[0.07]" />
        <span aria-hidden="true" className="pointer-events-none absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-red-500/25" />
        <div className="relative sp-rise">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-400/20 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-wide text-amber-300">
            <IconPhone className="h-3 w-3" /> NFC connected
          </span>
          <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.3em] text-sp-gold">Mkenya Asili</p>
          <h1 className="mt-1 font-display text-[28px] leading-tight text-white">Welcome to Your Story</h1>
          <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] text-white/80">
            {c?.welcomeMessage || "You have unlocked a unique piece of Kenyan heritage"}
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-[720px] px-4">
        {/* ── The piece ── */}
        <section className="sp-rise relative -mt-11 overflow-hidden rounded-2xl bg-white shadow-xl shadow-black/10" aria-label="The bracelet">
          {images.length > 0 ? (
            <StoryHeroGallery images={images} fallbackAlt={`${itemName} bracelet`}>{overlay}</StoryHeroGallery>
          ) : (
            <div className="relative bg-sp-dark">
              <ProductImage imageId={null} alt={`${bracelet.design.name}, photo coming soon`} size="full" placeholderSize="lg" className="aspect-[4/3] w-full" />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pb-4 pt-20">{overlay}</div>
            </div>
          )}

          <div className="p-5">
            <dl className="grid grid-cols-3 items-start gap-2">
              <div>
                <dt className="text-[9px] font-medium uppercase tracking-[0.12em] text-gray-400">Bracelet ID</dt>
                <dd className="mt-1 font-mono text-[12px] font-bold text-sp-red">{bracelet.code}</dd>
              </div>
              <div className="text-center">
                <dt className="text-[9px] font-medium uppercase tracking-[0.12em] text-gray-400">Origin</dt>
                <dd className="mt-1 text-[12px] font-medium text-gray-900">Kenya</dd>
              </div>
              <div className="text-right">
                <dt className="text-[9px] font-medium uppercase tracking-[0.12em] text-gray-400">Price</dt>
                <dd className="mt-1 text-[12px] font-bold text-sp-red">{formatUSD(bracelet.priceUSD)}</dd>
              </div>
            </dl>

            {colours.length > 0 && (
              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="text-[9px] font-medium uppercase tracking-[0.12em] text-gray-400">Traditional colours</p>
                <ul className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-2">
                  {colours.map((n) => (
                    <li key={n} className="flex items-center gap-1.5 text-[11px] capitalize text-gray-600">
                      <span className="h-[18px] w-[18px] rounded-full border border-black/10" style={{ backgroundColor: beadHex(n) }} aria-hidden="true" />
                      {n}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Link
              href={`${base}/artisan`}
              className="mt-4 flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50 p-3"
            >
              <Portrait src={photo} alt={`${artisanName}`} colors={bracelet.design.colors} swatchSize={36} className="h-11 w-11 flex-none rounded-full border-2 border-white shadow" />
              <span className="min-w-0 flex-1">
                <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-amber-700">Handcrafted by</span>
                <span className="block truncate text-[13.5px] font-semibold text-gray-900">{artisanName}</span>
                <span className="block truncate text-[11px] text-gray-500">{bracelet.community.name} Community</span>
              </span>
              <IconChevron className="h-4 w-4 flex-none text-gray-400" />
            </Link>

            {/* What the record can and can't say: never "authentic" from a link alone. */}
            <div className="mt-4 rounded-xl bg-gray-50 p-3">
              <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-gray-800">
                <IconCheck className="h-3.5 w-3.5 text-green-600" strokeWidth={2.4} />
                {st.label}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-gray-500">{st.detail}</p>
              <details className="mt-2 text-[11px] text-gray-500">
                <summary className="inline-flex min-h-[28px] cursor-pointer items-center gap-1 font-medium text-sp-red">
                  <IconInfo className="h-3.5 w-3.5" /> What this does and doesn&rsquo;t prove
                </summary>
                <p className="mt-1 leading-relaxed">{LINK_LIMIT_NOTE}</p>
              </details>
            </div>

            <details className="mt-3 text-[12px]">
              <summary className="flex min-h-[32px] cursor-pointer items-center justify-between text-[11px] font-medium text-gray-500">
                More about this piece <IconChevron className="h-3.5 w-3.5" />
              </summary>
              <dl className="mt-1 divide-y divide-gray-100">
                {more.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 py-2">
                    <dt className="text-gray-500">{k}</dt>
                    <dd className="text-right font-medium text-gray-900">{v}</dd>
                  </div>
                ))}
              </dl>
            </details>

            <div className="mt-4 space-y-2.5">
              {bracelet.status === "SOLD" && isOwner && (
                <ActivateButton
                  braceletId={bracelet.id}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-[13px] font-semibold text-white disabled:opacity-60"
                />
              )}
              <Link href={`${base}/artisan`} className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-sp-red px-4 text-[13px] font-semibold text-white">
                Discover My Bracelet
              </Link>
              {bracelet.status === "IN_STOCK" && (
                <Link href={`/shop/${bracelet.code}`} className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-gray-200 px-4 text-[12.5px] font-medium text-gray-800">
                  View in the shop &middot; {formatUSD(bracelet.priceUSD)}
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* ── About / care (written in the admin) ── */}
        {c?.itemDescription && (
          <section className="sp-card-shadow mt-4 rounded-2xl border border-gray-100 bg-white p-4" aria-labelledby="about">
            <Heading id="about" className="!text-[15px]">About this item</Heading>
            <Body className="mt-2">{c.itemDescription}</Body>
          </section>
        )}
        {c?.careInstructions && (
          <section className="sp-card-shadow mt-3 rounded-2xl border border-gray-100 bg-white p-4" aria-labelledby="care">
            <Heading id="care" className="!text-[15px]">Care</Heading>
            <Body className="mt-2">{c.careInstructions}</Body>
          </section>
        )}

        {/* ── Story stepper ── */}
        <nav className="mt-5" aria-label="The story of this bracelet">
          <Caption>Every product carries a story</Caption>
          <ol className="mt-2 flex flex-wrap items-center gap-x-1 gap-y-1.5">
            {STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true" className="text-[9px] text-gray-300">&rarr;</span>}
                {s === "The Product" ? (
                  <span aria-current="step" className="rounded-full bg-sp-red px-2.5 py-1 text-[10px] font-semibold text-white">{s}</span>
                ) : (
                  <span className="px-1.5 py-1 text-[10px] text-gray-400">{s}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>

        {/* ── Explore ── */}
        <section className="mt-6" aria-labelledby="ex">
          <Caption>Your journey</Caption>
          <Heading id="ex" className="mt-1 !text-[17px]">Explore Your Bracelet</Heading>
          <ul className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
            {tiles.map(({ href, label, sub, tone, Icon }) => (
              <li key={href}>
                <Link href={href} className="sp-card-shadow flex min-h-[60px] items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 transition-transform active:scale-[0.98]">
                  <IconTile tone={tone}><Icon className="h-[18px] w-[18px]" /></IconTile>
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-semibold leading-tight text-gray-900">{label}</span>
                    <span className="mt-0.5 block text-[10.5px] leading-tight text-gray-400">{sub}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Documents: issued only once activated ── */}
        {bracelet.status === "ACTIVATED" && (
          <section className="mt-6" aria-labelledby="docs">
            <Caption>Collectible</Caption>
            <Heading id="docs" className="mt-1 !text-[17px]">Your Bracelet Documents</Heading>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {docs.map(({ href, label, sub, Icon }) => (
                <li key={href}>
                  <Link href={href} className="flex h-full flex-col items-center rounded-xl border border-gray-100 bg-white px-2 py-4 text-center shadow-sm">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200"><Icon className="h-4 w-4" /></span>
                    <span className="mt-2 text-[11px] font-semibold text-gray-900">{label}</span>
                    <span className="mt-0.5 text-[9px] leading-tight text-gray-400">{sub}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Closing block ── */}
        <GradBlock className="mt-6">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.3em] text-sp-gold">Mkenya Asili</p>
          <p className="mt-2 font-display text-[18px] leading-snug">Rooted in Kenya.<br />Connected to the World.</p>
          <p className="mt-2.5 text-[11.5px] leading-relaxed text-white/80">
            Each bracelet connects you to a real Kenyan artisan and their community. The NFC chip is a bridge &mdash; from the hands that made it, to yours.
          </p>
          <Link href={`${base}/share`} className="mt-4 inline-flex min-h-[40px] items-center rounded-lg bg-white px-4 text-[12px] font-semibold text-sp-red">
            Share your story
          </Link>
        </GradBlock>

        <p className="px-1 pb-6 pt-5 text-center text-[11px] text-gray-400">
          Something not right with this piece?{" "}
          <Link href="/contact" className="font-medium text-sp-red underline">Tell us</Link>.
        </p>
      </div>
    </div>
  );
}
