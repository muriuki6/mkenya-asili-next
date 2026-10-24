"use client";

import { useState, useTransition } from "react";
import { earnShareReward } from "@/lib/bracelet-actions";
import { IconCopy, IconCheck, IconShare } from "./icons";

export default function SharePanel({
  url,
  title,
  captions,
  hashtags,
  braceletId,
  isOwner
}: {
  url: string;
  title: string;
  captions: string[];
  hashtags: string[];
  braceletId: string;
  isOwner: boolean;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [, start] = useTransition();

  function award() {
    if (!isOwner) return;
    start(async () => {
      const res = await earnShareReward(braceletId);
      if (res.ok && !res.alreadyEarned) setMsg("You earned 50 points for sharing.");
    });
  }

  async function copy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 2200);
    } catch {
      setMsg("Copying isn't available here. Select the text and copy it by hand.");
    }
  }

  async function nativeShare() {
    try {
      if (navigator.share) {
        await navigator.share({ title, text: captions[0], url });
        award();
        return;
      }
    } catch {
      return; // the person closed the share sheet
    }
    await copy("link", url);
    award();
  }

  const text = encodeURIComponent(`${captions[0]} ${url}`);
  const links = [
    { name: "WhatsApp", href: `https://wa.me/?text=${text}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { name: "X", href: `https://twitter.com/intent/tweet?text=${text}` }
  ];

  return (
    <div className="space-y-5">
      <div className="pp-card flex items-center gap-2 p-3">
        <input
          readOnly
          value={url}
          aria-label="Story link"
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 rounded-lg bg-ivory-dim px-3 py-2.5 font-mono text-[0.75rem] text-ink/80"
        />
        <button
          type="button"
          onClick={() => copy("link", url)}
          aria-label="Copy link"
          className="grid h-11 w-11 flex-none place-items-center rounded-lg border border-ink/15 text-ink"
        >
          {copied === "link" ? <IconCheck className="h-5 w-5" /> : <IconCopy className="h-5 w-5" />}
        </button>
      </div>

      <button
        type="button"
        onClick={nativeShare}
        className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-brand text-[0.9375rem] font-semibold text-white"
      >
        <IconShare className="h-5 w-5" /> Share this story
      </button>

      <div className="grid grid-cols-3 gap-2">
        {links.map((l) => (
          <a
            key={l.name}
            href={l.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={award}
            className="flex min-h-[48px] items-center justify-center rounded-xl border border-ink/15 bg-white text-[0.875rem] font-medium text-ink"
          >
            {l.name}
          </a>
        ))}
      </div>
      <p className="text-[0.75rem] text-ink/55">
        Instagram and TikTok don&rsquo;t accept links from a web page. Copy a caption below and paste it into the app.
      </p>
      {msg && <p role="status" className="text-[0.875rem] font-semibold text-brand-deep">{msg}</p>}

      <section aria-labelledby="caps">
        <h2 id="caps" className="font-display text-[1.25rem] text-brand-deep">Suggested captions</h2>
        <ul className="mt-3 space-y-3">
          {captions.map((c, i) => (
            <li key={i} className="pp-card p-4">
              <p className="text-[0.9375rem] leading-relaxed text-ink/85">{c}</p>
              <button
                type="button"
                onClick={() => copy(`c${i}`, `${c} ${url}`)}
                className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-ink/12 bg-ivory-dim text-[0.8125rem] font-medium text-ink"
              >
                {copied === `c${i}` ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
                {copied === `c${i}` ? "Copied" : "Copy caption"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="pp-card pp-gold-bg p-5">
        <h2 className="font-display text-[1.25rem] text-brand-deep">Hashtags</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {hashtags.map((h) => (
            <span key={h} className="rounded-full border border-brand/25 bg-white px-3 py-1.5 text-[0.8125rem] text-brand-deep">{h}</span>
          ))}
        </div>
        <button
          type="button"
          onClick={() => copy("tags", hashtags.join(" "))}
          className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-brand/25 bg-white text-[0.8125rem] font-medium text-brand-deep"
        >
          {copied === "tags" ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
          {copied === "tags" ? "Copied" : "Copy all hashtags"}
        </button>
      </section>
    </div>
  );
}
