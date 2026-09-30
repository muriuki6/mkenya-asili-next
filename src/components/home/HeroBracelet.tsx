"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import clsx from "clsx";
import { webglSupported } from "@/lib/bracelet/support";
import type { BraceletEngine, Quality } from "@/lib/bracelet/engine";
import { seedFromString } from "@/lib/bead-colors";
import ScanPhone from "./ScanPhone";
import BraceletStill from "./BraceletStill";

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
 * A real object in a transparent 3D scene: the canvas is cleared to alpha and
 * nothing is composited behind it, so the band, its shadow and nothing else
 * sit on the page. It arrives by being strung — beads appear in the order the
 * string would have run — and then it waits. It never spins on its own.
 *
 * Interaction is deliberately small: drag to turn the band, drag up or down to
 * tip it, pinch (or ctrl-wheel) to come closer, and tap the plate to read the
 * tag. A tap on touch never blocks the page scroll, because the canvas only
 * claims horizontal gestures.
 */
const HeroBracelet = forwardRef<
  BraceletHandle,
  {
    /** The design's stored colourway, comma separated. */
    colorway: string;
    /** Accessible description of the object. */
    label: string;
    onScan: () => void;
    /** True while a phone is reading the plate, so it can be drawn on top. */
    scanning?: boolean;
    className?: string;
  }
>(function HeroBracelet({ colorway, label, onScan, scanning = false, className }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BraceletEngine | null>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const [hovering, setHovering] = useState(false);
  const [ready, setReady] = useState(false);

  useImperativeHandle(ref, () => ({
    face: () => engineRef.current?.faceTag(),
    pulse: () => engineRef.current?.pulseTag(),
    release: () => engineRef.current?.release()
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame || !webglSupported()) return;

    // three.js is about 150 kB, so it is fetched after the first paint rather
    // than blocking it: the flat poster is on screen and legible while the
    // renderer arrives, then the real object cross-fades over it.
    let engine: BraceletEngine | null = null;
    let cancelled = false;
    let detach: (() => void) | null = null;

    import("@/lib/bracelet/engine").then(({ BraceletEngine: Engine }) => {
      if (cancelled || !canvasRef.current || !frameRef.current) return;
      const live = new Engine(canvasRef.current, {
        colorway,
        seed: seedFromString(colorway),
        quality: pickQuality(),
        onTapTag: () => onScanRef.current(),
        onHoverTag: setHovering
      });
      if (!live.ok) return;
      engine = live;
      engineRef.current = live;
      live.start();
      setReady(true);

      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          const el = frameRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          // 0 while the object is in view, 1 once it has scrolled past.
          const p = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)));
          live.setScroll(p);
        });
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);

      detach = () => {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        live.destroy();
      };
    });

    return () => {
      cancelled = true;
      detach?.();
      engine?.destroy();
      engineRef.current = null;
    };
  }, [colorway]);

  return (
    <div ref={frameRef} className={clsx("relative", className)}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        className={clsx(
          "absolute inset-0 block h-full w-full touch-pan-y transition-opacity duration-700 ease-editorial",
          ready ? "opacity-100" : "opacity-0",
          hovering ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
        )}
      />
      <BraceletStill
        colorway={colorway}
        label={label}
        className={clsx(
          "transition-opacity duration-700 ease-editorial",
          ready ? "opacity-0" : "opacity-100"
        )}
      />
      <ScanPhone active={scanning} engine={engineRef} />
      <p
        aria-hidden="true"
        className={clsx(
          "pointer-events-none absolute inset-x-0 bottom-0 text-center font-mono text-label uppercase tracking-wider transition-opacity duration-500",
          hovering ? "text-ochre opacity-100" : "text-bone/55 opacity-90"
        )}
      >
        {hovering ? "Tap the plate" : "Drag to turn it · pinch to come closer · tap the plate"}
      </p>
    </div>
  );
});

/**
 * Detail follows the device, not the layout: a phone gets the same bracelet
 * drawn with fewer triangles, a smaller shadow map and a capped pixel ratio.
 */
function pickQuality(): Quality {
  if (typeof navigator === "undefined") return "low";
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  return cores >= 8 && memory >= 4 && !coarse && !small ? "high" : "low";
}

export default HeroBracelet;
