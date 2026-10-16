import clsx from "clsx";

/**
 * The MKENYA ASILI mark: a registration seal. A ring of beads — the thing the
 * platform documents — closed by a hairline circle, the way a passport stamp or
 * a certificate seal closes. Used at three scales only: the header lockup, the
 * footer, and the printed certificate.
 */
export function Seal({
  className,
  ringClassName,
  size = 34,
  tone = "light"
}: {
  className?: string;
  /**
   * Applied to the ring of beads alone, leaving the enclosing circle and the
   * monogram still. This is what makes the mark behave like a bracelet being
   * turned on a wrist rather than a logo spinning — callers opt into motion by
   * passing a transform utility here.
   */
  ringClassName?: string;
  size?: number;
  tone?: "light" | "dark";
}) {
  const beads = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={clsx("flex-none", tone === "dark" ? "text-brand-tint" : "text-brand", className)}
    >
      <circle cx="24" cy="24" r="22.2" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <g className={ringClassName}>
        {beads.map((a) => (
          <circle
            key={a}
            cx="24"
            cy="24"
            r="2.05"
            fill="currentColor"
            transform={`rotate(${a} 24 24) translate(0 -15.6)`}
          />
        ))}
      </g>
      <path d="M17.4 27.6V20.4l6.6 4.3 6.6-4.3v7.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" />
    </svg>
  );
}

/**
 * Header / footer lockup. The wordmark is set in the display face with
 * deliberate tracking; the descriptor is monospaced and small so it reads as a
 * classification rather than a second headline.
 */
export function Wordmark({
  tone = "light",
  descriptor = "Kenyan identity, documented",
  showSeal = true,
  className
}: {
  tone?: "light" | "dark";
  descriptor?: string;
  showSeal?: boolean;
  className?: string;
}) {
  return (
    <span className={clsx("inline-flex items-center gap-3", className)}>
      {showSeal && <Seal tone={tone} size={30} />}
      <span className="flex flex-col">
        <span
          className={clsx(
            "font-display text-[1.28rem] font-semibold leading-none tracking-[-0.01em]",
            tone === "dark" ? "text-bone" : "text-ink"
          )}
        >
          Mkenya Asili
        </span>
        <span
          className={clsx(
            "mt-1 font-mono text-[0.5625rem] uppercase leading-none tracking-[0.19em]",
            tone === "dark" ? "text-brand-tint/85" : "text-brand/80"
          )}
        >
          {descriptor}
        </span>
      </span>
    </span>
  );
}

/**
 * The printed certificate seal: a full ring of set text, like a stamp struck
 * into paper. Rendered on the certificate only, where it earns its weight.
 */
export function CertificateSeal({ className }: { className?: string }) {
  const text = "MKENYA ASILI · DIGITAL PASSPORT · AUTHENTICATED · ";
  return (
    <svg viewBox="0 0 200 200" className={clsx("w-full", className)} fill="none" role="img" aria-label="Mkenya Asili authenticity seal">
      <defs>
        <path id="seal-circle" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" />
      </defs>
      <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <circle cx="100" cy="100" r="62" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <text
        fill="currentColor"
        fontSize="9.5"
        letterSpacing="2.6"
        fontFamily="var(--font-mono), monospace"
      >
        <textPath href="#seal-circle" startOffset="0">
          {text}
        </textPath>
      </text>
      {Array.from({ length: 22 }, (_, i) => (
        <circle
          key={i}
          cx="100"
          cy="100"
          r="1.7"
          fill="currentColor"
          opacity="0.55"
          transform={`rotate(${(i * 360) / 22} 100 100) translate(0 -75)`}
        />
      ))}
      <g stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="square">
        <path d="M74 112V88l26 15 26-15v24" />
      </g>
    </svg>
  );
}
