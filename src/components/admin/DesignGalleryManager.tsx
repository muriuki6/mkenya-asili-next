"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addDesignImageAction,
  deleteDesignImageAction,
  moveDesignImageAction,
  replaceDesignImageAction,
  setDesignImageAltAction
} from "@/lib/admin-actions/design-images";

// Mirrors the server limits in src/lib/product-images.ts. The server re-checks both.
const MAX_IMAGES = 8;
const MAX_FULL_BYTES = 450_000;
const MAX_THUMB_BYTES = 60_000;
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Img = { id: string; alt: string; width: number; height: number };
type Staged = { key: string; file: File; preview: string; alt: string };
type Msg = { tone: "ok" | "error"; text: string } | null;

const approxBytes = (dataUrl: string) => Math.floor(((dataUrl.length - dataUrl.indexOf(",") - 1) * 3) / 4);

/** Crop-free resize in the browser: a full copy (1400px) and a thumbnail (360px), both JPEG. */
async function prepare(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("unreadable"));
      i.src = url;
    });
    const render = (side: number, q: number) => {
      const s = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * s));
      const h = Math.max(1, Math.round(img.naturalHeight * s));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return { url: c.toDataURL("image/jpeg", q), w, h };
    };
    let q = 0.86;
    let full = render(1400, q);
    while (approxBytes(full.url) > MAX_FULL_BYTES && q > 0.45) full = render(1400, (q -= 0.08));
    let tq = 0.8;
    let thumb = render(360, tq);
    while (approxBytes(thumb.url) > MAX_THUMB_BYTES && tq > 0.4) thumb = render(360, (tq -= 0.1));
    return { full: full.url, thumb: thumb.url, width: full.w, height: full.h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const btn =
  "min-h-[36px] rounded-[3px] border border-ink/25 px-2.5 text-[0.75rem] font-medium hover:border-ink disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export function DesignGalleryManager({ designId, designName, images }: { designId: string; designName: string; images: Img[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [staged, setStaged] = useState<Staged[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [over, setOver] = useState(false);
  const [toRemove, setToRemove] = useState<Img | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const replaceTarget = useRef<string | null>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const pickInput = useRef<HTMLInputElement>(null);

  const working = busy || pending;
  const slots = MAX_IMAGES - images.length - staged.length;

  const done = (text: string) => {
    setMsg({ tone: "ok", text });
    start(() => router.refresh());
  };

  function stage(files: FileList | File[]) {
    setMsg(null);
    const list = Array.from(files);
    const problems: string[] = [];
    const next: Staged[] = [];
    for (const f of list) {
      if (next.length >= slots) {
        problems.push(`Only ${MAX_IMAGES} photos fit. Skipped ${f.name}.`);
        continue;
      }
      if (!TYPES.includes(f.type)) problems.push(`${f.name} is not a JPG, PNG or WebP.`);
      else if (f.size > MAX_SOURCE_BYTES) problems.push(`${f.name} is over 15 MB.`);
      else next.push({ key: `${f.name}-${f.size}-${Math.random()}`, file: f, preview: URL.createObjectURL(f), alt: "" });
    }
    setStaged((s) => [...s, ...next]);
    if (problems.length) setMsg({ tone: "error", text: problems.join(" ") });
  }

  async function uploadAll() {
    setBusy(true);
    setMsg(null);
    let ok = 0;
    const errors: string[] = [];
    const remaining: Staged[] = [];
    for (const s of staged) {
      try {
        const px = await prepare(s.file);
        const res = await addDesignImageAction({ designId, alt: s.alt, ...px });
        if (res.ok) {
          ok++;
          URL.revokeObjectURL(s.preview);
        } else {
          errors.push(`${s.file.name}: ${res.error}`);
          remaining.push(s);
        }
      } catch {
        errors.push(`${s.file.name}: could not be read.`);
        remaining.push(s);
      }
    }
    setStaged(remaining);
    setBusy(false);
    if (errors.length) setMsg({ tone: "error", text: `${ok ? `${ok} uploaded. ` : ""}${errors.join(" ")}` });
    if (ok && !errors.length) done(`${ok} ${ok === 1 ? "photo" : "photos"} uploaded.`);
    else if (ok) start(() => router.refresh());
  }

  async function run(label: string, fn: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setBusy(true);
    setMsg(null);
    let res: { ok: true } | { ok: false; error: string };
    try {
      res = await fn();
    } catch {
      res = { ok: false, error: "Something went wrong on the server. Nothing was changed. Please try again." };
    }
    setBusy(false);
    if (res.ok) done(label);
    else setMsg({ tone: "error", text: res.error });
  }

  async function replaceWith(file: File | undefined) {
    const id = replaceTarget.current;
    if (!file || !id) return;
    if (!TYPES.includes(file.type) || file.size > MAX_SOURCE_BYTES) return setMsg({ tone: "error", text: "Choose a JPG, PNG or WebP under 15 MB." });
    await run("Photo replaced.", async () => {
      try {
        return await replaceDesignImageAction({ imageId: id, ...(await prepare(file)) });
      } catch {
        return { ok: false as const, error: "That photo could not be read." };
      }
    });
    if (replaceInput.current) replaceInput.current.value = "";
  }

  return (
    <section aria-labelledby="photographs" className="mt-14 border-t border-dashed border-ink/25 pt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 id="photographs" className="font-display text-title-sm">Photographs</h2>
          <p className="mt-1 max-w-measure text-meta text-stone">
            The first photo is the primary image on cards and the product page. Changes here save immediately.
          </p>
        </div>
        <p className="font-mono text-label uppercase tracking-wider text-stone">{images.length} / {MAX_IMAGES}</p>
      </div>

      <div role="status" aria-live="polite" className="mt-4 min-h-[1.5rem]">
        {msg && (
          <p className={`border px-3 py-2 text-sm ${msg.tone === "ok" ? "border-ink/20 bg-ink/[0.04] text-ink" : "border-danger/40 bg-danger/5 text-danger"}`}>
            {msg.text}
          </p>
        )}
      </div>

      {images.length === 0 && staged.length === 0 && (
        <div className="mt-4 border border-dashed border-ink/30 px-6 py-8 text-center">
          <p className="font-display text-title-xs">No photographs yet</p>
          <p className="mt-1 text-meta text-stone">Until you add some, the shop shows this design as its drawn colourway.</p>
        </div>
      )}

      {images.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((im, i) => (
            <li key={im.id} className="flex flex-col border border-ink/15 bg-bone">
              <div className="relative aspect-square bg-bone-dim">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/product-image/${im.id}?size=thumb`} alt={im.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                {i === 0 && (
                  <span className="absolute left-2 top-2 bg-brand px-2 py-1 font-mono text-label uppercase tracking-wider text-bone">Primary</span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-2 p-2.5">
                <label className="sr-only" htmlFor={`alt-${im.id}`}>Description of photo {i + 1}</label>
                <input
                  id={`alt-${im.id}`}
                  defaultValue={im.alt}
                  maxLength={160}
                  disabled={working}
                  onBlur={(e) => {
                    const v = e.currentTarget.value.trim();
                    if (v && v !== im.alt) void run("Description saved.", () => setDesignImageAltAction(im.id, v));
                  }}
                  className="w-full rounded-[3px] border border-ink/20 bg-bone px-2 py-1.5 text-[0.8125rem] focus:border-brand focus:outline-none"
                />
                <div className="mt-auto flex flex-wrap gap-1.5">
                  {i > 0 && <button type="button" disabled={working} onClick={() => run("Primary photo changed.", () => moveDesignImageAction(im.id, "first"))} className={btn}>Make primary</button>}
                  <button type="button" disabled={working || i === 0} aria-label={`Move photo ${i + 1} earlier`} onClick={() => run("Photo moved.", () => moveDesignImageAction(im.id, "up"))} className={btn}>←</button>
                  <button type="button" disabled={working || i === images.length - 1} aria-label={`Move photo ${i + 1} later`} onClick={() => run("Photo moved.", () => moveDesignImageAction(im.id, "down"))} className={btn}>→</button>
                  <button type="button" disabled={working} onClick={() => { replaceTarget.current = im.id; replaceInput.current?.click(); }} className={btn}>Replace</button>
                  <button type="button" disabled={working} aria-label={`Remove photo ${i + 1}`} onClick={() => { setToRemove(im); dialog.current?.showModal(); }} className={`${btn} text-danger`}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <input ref={replaceInput} type="file" accept={TYPES.join(",")} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void replaceWith(e.target.files?.[0])} />

      {slots > 0 && (
        <div
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); stage(e.dataTransfer.files); }}
          className={`mt-6 border border-dashed px-5 py-6 transition-colors ${over ? "border-brand bg-brand/5" : "border-ink/30"}`}
        >
          <p className="text-sm">Drop photos here, or choose several at once. You can add {slots} more.</p>
          <label className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-[3px] bg-ink px-4 text-sm font-medium text-bone hover:bg-ink-soft focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
            Choose photos
            <input ref={pickInput} type="file" multiple accept={TYPES.join(",")} className="sr-only" onChange={(e) => { if (e.target.files) stage(e.target.files); e.target.value = ""; }} />
          </label>
          <p className="mt-2 text-meta text-stone">JPG, PNG or WebP, up to 15 MB each. They are resized in your browser before upload.</p>
        </div>
      )}

      {staged.length > 0 && (
        <div className="mt-6">
          <h3 className="font-display text-title-xs">Ready to upload ({staged.length})</h3>
          <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {staged.map((s, i) => (
              <li key={s.key} className="flex flex-col border border-dashed border-ink/30 bg-bone">
                <div className="aspect-square bg-bone-dim">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.preview} alt={`Preview of ${s.file.name}`} className="h-full w-full object-cover" />
                </div>
                <div className="space-y-2 p-2.5">
                  <label className="sr-only" htmlFor={`new-alt-${s.key}`}>Description of {s.file.name}</label>
                  <input
                    id={`new-alt-${s.key}`}
                    value={s.alt}
                    maxLength={160}
                    placeholder={`${designName}, view ${images.length + i + 1}`}
                    onChange={(e) => setStaged((all) => all.map((x) => (x.key === s.key ? { ...x, alt: e.target.value } : x)))}
                    className="w-full rounded-[3px] border border-ink/20 bg-bone px-2 py-1.5 text-[0.8125rem] focus:border-brand focus:outline-none"
                  />
                  <button type="button" disabled={working} onClick={() => { URL.revokeObjectURL(s.preview); setStaged((all) => all.filter((x) => x.key !== s.key)); }} className={btn}>
                    Discard
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" disabled={working} onClick={() => void uploadAll()} className="mt-4 min-h-[46px] rounded-[3px] bg-brand px-5 text-sm font-medium text-bone hover:bg-brand-deep disabled:opacity-50">
            {busy ? "Uploading…" : `Upload ${staged.length} ${staged.length === 1 ? "photo" : "photos"}`}
          </button>
        </div>
      )}

      <dialog
        ref={dialog}
        onClose={() => setToRemove(null)}
        aria-labelledby="remove-title"
        className="w-[min(92vw,26rem)] rounded-[3px] border border-ink/20 bg-bone p-0 text-ink backdrop:bg-ink/60"
      >
        <div className="p-6">
          <h3 id="remove-title" className="font-display text-title-xs">Remove this photo?</h3>
          <p className="mt-2 text-meta text-stone">
            It is deleted from this design and from the shop. The design and its other photos are not affected.
          </p>
          {toRemove && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/product-image/${toRemove.id}?size=thumb`} alt={toRemove.alt} className="mt-4 h-24 w-24 object-cover" />
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" autoFocus onClick={() => dialog.current?.close()} className="min-h-[44px] rounded-[3px] border border-ink/25 px-4 text-sm font-medium hover:border-ink">
              Keep photo
            </button>
            <button
              type="button"
              onClick={() => {
                const target = toRemove;
                dialog.current?.close();
                if (target) void run("Photo removed.", () => deleteDesignImageAction(target.id));
              }}
              className="min-h-[44px] rounded-[3px] bg-danger px-4 text-sm font-medium text-bone hover:bg-danger-lift"
            >
              Remove photo
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
