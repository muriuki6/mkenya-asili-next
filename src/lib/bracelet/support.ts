/**
 * Capability probes for the hero object.
 *
 * Kept apart from the renderer on purpose: this module pulls in nothing, so
 * the page can ask whether WebGL is available before deciding whether to
 * download three.js at all. On a device that cannot run the scene, or on a
 * first paint where the chunk has not arrived, the flat poster in
 * `BraceletStill` is what the visitor sees.
 */

/** Is there a WebGL context to build a scene in at all? */
export function webglSupported(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const probe = document.createElement("canvas");
    return Boolean(
      probe.getContext("webgl2") ||
        probe.getContext("webgl") ||
        probe.getContext("experimental-webgl")
    );
  } catch {
    return false;
  }
}
