/**
 * The public site's background: a calm warm-ivory ground, two very soft
 * colour glows that drift slowly, and a faint woven bead-lattice that fades
 * out toward the centre so text always sits on a quiet surface. Fixed, so
 * content glides over it. Decorative only (aria-hidden, no pointer events),
 * static for visitors who ask for reduced motion. Not used in /admin.
 */
export function SiteBackdrop() {
  return (
    <div className="site-backdrop" aria-hidden="true">
      <div className="sb-glow sb-glow--blush" />
      <div className="sb-glow sb-glow--sand" />
      <div className="sb-lattice" />
    </div>
  );
}
