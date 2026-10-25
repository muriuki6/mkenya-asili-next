"use client";

import { useEffect, useState, useTransition } from "react";
import { earnShareReward } from "@/lib/piece-actions";
import { IconCopy, IconCheck, IconInstagram, IconVideo, IconWhatsapp, IconFacebook, IconDownload, IconShare } from "./icons";

type Hero = { src: string; alt: string } | null;

/**
 * Everything on the share page that needs the browser: copying, the share
 * sheet, and the four app tiles. WhatsApp and Facebook accept a link, so they
 * open with the caption filled in; Instagram and TikTok do not, so those tiles
 * copy the caption and link and open the app's site, and say so.
 */
export default function SharePanel({
  url,
  title,
  hero,
  itemName,
  byline,
  captions,
  hashtags,
  braceletId,
  isOwner
}: {
  url: string;
  title: string;
  hero: Hero;
  itemName: string;
  byline: string;
  captions: string[];
  hashtags: string[];
  braceletId: string;
  isOwner: boolean;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [, start] = useTransition();

  useEffect(() => { setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function"); }, []);

  function award() {
    if (!isOwner) return;
    start(async () => {
      const res = await earnShareReward(braceletId);
      if (res.ok && !res.alreadyEarned) setMsg("You earned points for sharing your story.");
    });
  }

  async function copy(key: string, text: string, done?: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 2200);
      if (done) setMsg(done);
      return true;
    } catch {
      setMsg("Copying isn't available here. Select the text and copy it by hand.");
      return false;
    }
  }

  async function viaApp(name: string, site: string, hint: string) {
    const ok = await copy(name, `${captions[0]} ${url}`, `Caption and link copied. ${hint}`);
    if (ok) {
      window.open(site, "_blank", "noopener,noreferrer");
      award();
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, text: captions[0], url });
      award();
    } catch {
      /* the person closed the share sheet */
    }
  }

  const text = encodeURIComponent(`${captions[0]} ${url}`);
  const tile = "flex min-h-[86px] flex-col justify-between rounded-2xl p-4 text-left text-white shadow-md transition-transform active:scale-[0.98]";

  return (
    <div className="space-y-6">
      {/* ── The card people are sharing ── */}
      <div className="sp-card-shadow overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg shadow-black/5">
        <div className="relative bg-sp-dark">
          {hero ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero.src} alt={hero.alt} className="aspect-[16/9] w-full object-cover" />
          ) : (
            <div className="aspect-[16/9] w-full bg-gradient-to-br from-sp-dark to-sp-red" />
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pb-3.5 pt-20">
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.2em] text-sp-gold">Mkenya Asili</p>
            <p className="mt-0.5 font-display text-[18px] leading-tight text-white">{itemName}</p>
            <p className="mt-0.5 text-[10px] text-white/80">{byline}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-gray-50 p-3">
          <input
            readOnly
            value={url}
            aria-label="Story link"
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5 font-mono text-[10.5px] text-gray-600"
          />
          <button
            type="button"
            onClick={() => copy("link", url, "Link copied.")}
            aria-label="Copy link"
            className="grid h-10 w-10 flex-none place-items-center rounded-lg border border-gray-200 bg-white text-gray-700"
          >
            {copied === "link" ? <IconCheck className="h-4 w-4 text-green-600" /> : <IconCopy className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* ── Share on ── */}
      <section aria-labelledby="on">
        <h2 id="on" className="font-display text-[16px] text-sp-red">Share On</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => viaApp("Instagram", "https://www.instagram.com/", "Open Instagram and paste it into your story or post.")} className={`${tile} bg-gradient-to-br from-purple-600 to-pink-600`}>
            <IconInstagram className="h-[18px] w-[18px]" />
            <span><span className="block text-[12.5px] font-semibold">Instagram</span><span className="block text-[10px] text-white/75">Share to your Story</span></span>
          </button>
          <button type="button" onClick={() => viaApp("TikTok", "https://www.tiktok.com/", "Paste it into your video's caption.")} className={`${tile} bg-gradient-to-br from-stone-700 to-stone-900`}>
            <IconVideo className="h-[18px] w-[18px]" />
            <span><span className="block text-[12.5px] font-semibold">TikTok</span><span className="block text-[10px] text-white/75">Share a short video</span></span>
          </button>
          <a href={`https://wa.me/?text=${text}`} target="_blank" rel="noopener noreferrer" onClick={award} className={`${tile} bg-gradient-to-br from-green-500 to-green-600`}>
            <IconWhatsapp className="h-[18px] w-[18px]" />
            <span><span className="block text-[12.5px] font-semibold">WhatsApp</span><span className="block text-[10px] text-white/75">Send to contacts</span></span>
          </a>
          <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" onClick={award} className={`${tile} bg-gradient-to-br from-blue-600 to-blue-700`}>
            <IconFacebook className="h-[18px] w-[18px]" />
            <span><span className="block text-[12.5px] font-semibold">Facebook</span><span className="block text-[10px] text-white/75">Post to timeline</span></span>
          </a>
        </div>
        {canShare && (
          <button type="button" onClick={nativeShare} className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white text-[12px] font-medium text-gray-800">
            <IconShare className="h-4 w-4" /> More apps&hellip;
          </button>
        )}
        {msg && <p role="status" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">{msg}</p>}
      </section>

      {hero && (
        <div className="sp-card-shadow flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-3">
          <span className="grid h-9 w-9 flex-none place-items-center rounded-lg bg-amber-50 text-amber-600"><IconDownload className="h-4 w-4" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-gray-900">Download &amp; Share</p>
            <p className="text-[10.5px] text-gray-500">Save your bracelet image</p>
          </div>
          <a href={hero.src} download className="flex-none rounded-lg border border-gray-200 px-3 py-1.5 text-[11px] font-medium text-gray-800">Download</a>
        </div>
      )}

      {/* ── Captions ── */}
      <section aria-labelledby="caps">
        <h2 id="caps" className="font-display text-[16px] text-sp-red">Suggested Captions</h2>
        <ul className="mt-3 space-y-3">
          {captions.map((c, i) => (
            <li key={i} className="sp-card-shadow rounded-xl border border-gray-100 bg-white p-3.5">
              <p className="text-[12px] leading-relaxed text-gray-800">{c}</p>
              <button
                type="button"
                onClick={() => copy(`c${i}`, `${c} ${url}`)}
                className="mt-3 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-red-100 bg-red-50/50 text-[11px] font-medium text-gray-800"
              >
                {copied === `c${i}` ? <IconCheck className="h-3.5 w-3.5 text-green-600" /> : <IconCopy className="h-3.5 w-3.5" />}
                {copied === `c${i}` ? "Copied" : "Copy Caption"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Hashtags ── */}
      <section className="rounded-2xl border border-amber-100 bg-amber-50 p-4" aria-labelledby="tags">
        <h2 id="tags" className="font-display text-[15px] text-sp-red">Hashtags</h2>
        <ul className="mt-4 flex flex-wrap gap-2">
          {hashtags.map((h) => (
            <li key={h} className="rounded-full border border-red-200 bg-white px-2.5 py-1 text-[10px] font-medium text-sp-red">{h}</li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => copy("tags", hashtags.join(" "))}
          className="mt-4 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-amber-200 bg-white/60 text-[11px] font-medium text-gray-800"
        >
          {copied === "tags" ? <IconCheck className="h-3.5 w-3.5 text-green-600" /> : <IconCopy className="h-3.5 w-3.5" />}
          {copied === "tags" ? "Copied" : "Copy All Hashtags"}
        </button>
      </section>
    </div>
  );
}
