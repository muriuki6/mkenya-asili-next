import clsx from "clsx";

/**
 * The few icons the settings page needs that the shared icon set does not
 * have. 24px grid, currentColor, round caps, drawn inline.
 */
const PATHS = {
  image: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m4 17 4.5-4.5 3.5 3.5 3-3 5 5" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h8M18 7h2M4 17h2M12 17h8" />
      <circle cx="15" cy="7" r="2.3" />
      <circle cx="9" cy="17" r="2.3" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 7.9v.1" />
    </>
  )
} as const;

export type SettingsGlyphName = keyof typeof PATHS;

export function SettingsGlyph({
  name,
  size = 18,
  strokeWidth = 1.7,
  className
}: {
  name: SettingsGlyphName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={clsx("flex-none", className)}
    >
      {PATHS[name]}
    </svg>
  );
}
