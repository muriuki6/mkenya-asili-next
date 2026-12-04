"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const OUT = 384; // exported square, in pixels
const VIEW = 240; // on-screen crop square
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Photo picker with a square crop.
 *
 * Choose or drop a photo, drag to position it, zoom, and it is cropped and
 * shrunk to a small JPEG right here in the browser. Only that result is sent,
 * through two hidden inputs inside the settings form, so saving the profile
 * saves the photo too. On a phone the file picker offers the camera.
 */
export function AvatarUploader({ currentSrc, name }: { currentSrc: string | null; name: string }) {
  const [src, setSrc] = useState<string | null>(currentSrc);
  const [editing, setEditing] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  // Held in state, not set on the DOM: React re-renders reset an uncontrolled hidden input.
  const [data, setData] = useState("");
  const [removed, setRemoved] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  /** Scale at which the image just covers the crop square, times the zoom. */
  const scaleFor = useCallback(
    (img: HTMLImageElement, z: number) => (VIEW / Math.min(img.naturalWidth, img.naturalHeight)) * z,
    []
  );

  const clamp = useCallback(
    (img: HTMLImageElement, z: number, o: { x: number; y: number }) => {
      const s = scaleFor(img, z);
      const maxX = Math.max(0, (img.naturalWidth * s - VIEW) / 2);
      const maxY = Math.max(0, (img.naturalHeight * s - VIEW) / 2);
      return { x: Math.min(maxX, Math.max(-maxX, o.x)), y: Math.min(maxY, Math.max(-maxY, o.y)) };
    },
    [scaleFor]
  );

  const draw = useCallback(
    (size: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !editing) return;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const k = size / VIEW;
      const s = scaleFor(editing, zoom) * k;
      const w = editing.naturalWidth * s;
      const h = editing.naturalHeight * s;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(editing, size / 2 - w / 2 + offset.x * k, size / 2 - h / 2 + offset.y * k, w, h);
    },
    [editing, zoom, offset, scaleFor]
  );

  useEffect(() => {
    if (editing) draw(VIEW);
  }, [editing, draw]);

  /** Tell the form it changed (the unsaved-changes bar listens for this), after state has settled. */
  function notifyForm() {
    setTimeout(() => formRef.current?.closest("form")?.dispatchEvent(new Event("input", { bubbles: true })), 0);
  }

  function load(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!TYPES.includes(file.type)) return setError("Choose a JPG, PNG or WebP photo.");
    if (file.size > MAX_BYTES) return setError("That photo is over 5 MB. Choose a smaller one.");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setEditing(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError("We could not read that image. Try another.");
    };
    img.src = url;
  }

  function confirm() {
    if (!editing) return;
    draw(OUT);
    const out = canvasRef.current!.toDataURL("image/jpeg", 0.86);
    setData(out);
    setRemoved(false);
    setSrc(out);
    setEditing(null);
    notifyForm();
  }

  function remove() {
    setData("");
    setRemoved(true);
    setSrc(null);
    setEditing(null);
    setError("");
    if (fileRef.current) fileRef.current.value = "";
    notifyForm();
  }

  const initial = name.trim().charAt(0).toUpperCase() || "·";

  return (
    <div ref={formRef}>
      <input type="hidden" name="avatarData" value={data} readOnly />
      <input type="hidden" name="removeAvatar" value={removed ? "1" : ""} readOnly />

      {editing ? (
        <div className="max-w-[16rem]">
          <div
            className="relative touch-none overflow-hidden rounded-full bg-ink/10 ring-1 ring-ink/20"
            style={{ width: VIEW, height: VIEW, cursor: "grab" }}
            onPointerDown={(e) => {
              (e.target as HTMLElement).setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
            }}
            onPointerMove={(e) => {
              if (!drag.current) return;
              setOffset(clamp(editing, zoom, { x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y }));
            }}
            onPointerUp={() => (drag.current = null)}
          >
            <canvas ref={canvasRef} width={VIEW} height={VIEW} className="h-full w-full" aria-label="Photo preview. Drag to reposition." />
          </div>
          <label className="mt-4 block font-mono text-label uppercase tracking-wider text-stone" htmlFor="avatar-zoom">
            Zoom
          </label>
          <input
            id="avatar-zoom"
            type="range"
            min={1}
            max={3}
            step={0.02}
            value={zoom}
            onChange={(e) => {
              const z = Number(e.target.value);
              setZoom(z);
              setOffset((o) => clamp(editing, z, o));
            }}
            className="mt-1 w-full accent-brand"
          />
          <p className="mt-1 text-meta text-stone">Drag the photo to position it.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={confirm} className="min-h-[44px] rounded-full bg-brand px-5 text-sm font-medium text-bone transition-colors hover:bg-brand-deep">
              Use this photo
            </button>
            <button type="button" onClick={() => setEditing(null)} className="min-h-[44px] rounded-full border-2 border-brand bg-white px-5 text-sm font-medium text-brand-deep transition-colors hover:bg-brand-tint/40">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-5">
          <div className="h-24 w-24 flex-none overflow-hidden rounded-full bg-brand-tint/50 ring-2 ring-brand/20 sm:h-28 sm:w-28">
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt="Your current profile photo" className="h-full w-full object-cover" />
            ) : (
              <span className="grid h-full w-full place-items-center font-display text-3xl text-ink/70" aria-hidden="true">{initial}</span>
            )}
          </div>
          <div
            onDragOver={(e) => { e.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); }}
            className={`min-w-[min(13rem,100%)] flex-1 rounded-[14px] border-2 border-dashed px-4 py-4 transition-colors ${over ? "border-brand bg-brand-tint/40" : "border-brand/30 bg-brand-tint/15"}`}
          >
            <p className="text-[0.9375rem] font-medium text-ink">Drop a photo here, or</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="relative inline-flex min-h-[44px] cursor-pointer items-center rounded-full border-2 border-brand bg-white px-5 text-sm font-medium text-brand-deep transition-colors hover:bg-brand-tint/40 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
                {src ? "Change photo" : "Choose a photo"}
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
              </label>
              {src && (
                <button type="button" onClick={remove} className="min-h-[44px] px-3 text-sm font-medium text-danger underline underline-offset-4">
                  Remove photo
                </button>
              )}
            </div>
            <p className="mt-2 text-meta text-stone">JPG, PNG or WebP, up to 5 MB.</p>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-meta text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
