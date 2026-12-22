"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import clsx from "clsx";
import { ArtifactBracelet } from "@/lib/bracelet/artifact-canvas";
import ScanPhone from "./ScanPhone";

export type BraceletHandle = {
  /** Turn the plate to the viewer and hold the band still to be read. */
  face: () => void;
  /** Light the plate and let the pulse travelling out of the tag go. */
  pulse: () => void;
  /** Hand control back to the visitor once a read is done. */
  release: () => void;
};

/**
 * The bracelet, live in the page.
 *
 * The artifact's canvas bracelet, with the existing scan phone and passport
 * flow layered into the site. It arrives bead by bead, then idly turns until
 * someone drags it or taps the NFC plate.
 *
 * Interaction follows the supplied artifact: drag to turn, tap the plate (or
 * the visible control below it) to read the tag, and reweave to see a new
 * pattern. The canvas only claims horizontal gestures so touch scrolling works.
 */
const HeroBracelet = forwardRef<
  BraceletHandle,
  {
    /** Accessible description of the object. */
    label: string;
    onScan: () => void;
    /** True while a phone is reading the plate, so it can be drawn on top. */
    scanning?: boolean;
    className?: string;
    /** "light" draws it for a white page (phones); "dark" is the desktop hero. */
    tone?: "dark" | "light";
    /** A bigger bracelet that fills a narrow screen (phones and tablets). */
    large?: boolean;
  }
>(function HeroBracelet(
  { label, onScan, scanning = false, className, tone = "dark", large = false },
  ref,
) {
  const light = tone === "light";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ArtifactBracelet | null>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const [hovering, setHovering] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);

  useImperativeHandle(ref, () => ({
    face: () => engineRef.current?.faceTag(),
    pulse: () => engineRef.current?.pulseTag(),
    release: () => engineRef.current?.release(),
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame) return;

    const live = new ArtifactBracelet(canvas, {
      onTap: () => onScanRef.current(),
      onDrag: () => setHintVisible(false),
      onHover: setHovering,
      ...(large
        ? {
            radiusScale: 0.43,
            heightRatio: 0.84,
            ...(light ? { shadowAlpha: 0.24 } : {}),
          }
        : {}),
    });
    engineRef.current = live;

    return () => {
      live.destroy();
      engineRef.current = null;
    };
  }, [light, large]);

  return (
    <div className={clsx("w-full", className)} data-tone={tone}>
      <div
        ref={frameRef}
        className="artifact-bracelet-stage relative mx-auto w-full"
        style={{ aspectRatio: large ? "100 / 84" : "100 / 68" }}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={label}
          className={clsx(
            "artifact-bracelet-canvas absolute inset-0 block h-full w-full touch-pan-y",
            hovering ? "cursor-pointer" : "cursor-grab active:cursor-grabbing",
          )}
        />
        <ScanPhone active={scanning} engine={engineRef} />
      </div>

      <div
        className={clsx(
          "artifact-bracelet-tools mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-sm",
          light ? "text-ink/70" : "text-bone/65",
        )}
      >
        <button
          type="button"
          onClick={() => onScanRef.current()}
          className={clsx(
            "artifact-bracelet-tap inline-flex min-h-12 items-center justify-center rounded-full border border-transparent bg-brand px-[22px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            light
              ? "text-white hover:bg-brand-deep"
              : "text-ink hover:bg-brand-tint",
          )}
        >
          Tap the bracelet
        </button>
        <span
          aria-live="polite"
          className={clsx(
            "transition-opacity duration-500",
            hintVisible ? "opacity-100" : "opacity-0",
          )}
        >
          {hovering ? "Tap the plate" : "Drag to turn it."}
        </span>
        <button
          type="button"
          onClick={() => engineRef.current?.reweave()}
          className={clsx(
            "artifact-bracelet-weave min-h-11 bg-transparent px-1 text-brand underline decoration-brand/70 underline-offset-4 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            light ? "hover:text-brand-deep" : "hover:text-brand-tint",
          )}
        >
          Weave a new pattern
        </button>
      </div>
    </div>
  );
});

export default HeroBracelet;
