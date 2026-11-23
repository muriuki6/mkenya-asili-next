import clsx from "clsx";

/**
 * One small stroke-icon set for the interface (1.6px, round caps, 24px grid),
 * drawn inline so no icon package is added. Decorative by default: pass
 * `label` when an icon stands alone without text.
 */
const PATHS = {
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20c.6-3.8 3.7-6 7.5-6s6.9 2.2 7.5 6" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.800 2.800l-.1-.1a1.600 1.600 0 0 0-1.800-.3 1.600 1.600 0 0 0-1 1.500V20.500a2 2 0 1 1-4 0v-.1a1.600 1.600 0 0 0-1-1.500 1.600 1.600 0 0 0-1.800.3l-.1.1a2 2 0 1 1-2.800-2.800l.1-.1a1.600 1.600 0 0 0 .3-1.800 1.600 1.600 0 0 0-1.500-1H3.500a2 2 0 1 1 0-4h.1a1.600 1.600 0 0 0 1.500-1 1.600 1.600 0 0 0-.3-1.800l-.1-.1a2 2 0 1 1 2.800-2.800l.1.100a1.600 1.600 0 0 0 1.800.3h0a1.600 1.600 0 0 0 1-1.500V3.500a2 2 0 1 1 4 0v.1a1.600 1.600 0 0 0 1 1.500h0a1.600 1.600 0 0 0 1.800-.3l.1-.1a2 2 0 1 1 2.800 2.800l-.1.100a1.600 1.600 0 0 0-.3 1.800v0a1.600 1.600 0 0 0 1.500 1h.2a2 2 0 1 1 0 4h-.1a1.600 1.600 0 0 0-1.500 1Z" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" /></>,
  shield: <><path d="M12 3 4.500 6v5.500c0 4.600 3.100 8 7.500 9.500 4.400-1.500 7.500-4.900 7.500-9.500V6L12 3Z" /><path d="m9 12 2.200 2.200L15.500 10" /></>,
  camera: <><path d="M4 8.500A2.500 2.500 0 0 1 6.500 6h1.200l1.100-1.700c.2-.3.600-.5 1-.5h4.400c.4 0 .8.200 1 .5L16.300 6h1.200A2.500 2.500 0 0 1 20 8.500v8A2.500 2.500 0 0 1 17.500 19h-11A2.500 2.500 0 0 1 4 16.500v-8Z" /><circle cx="12" cy="12.500" r="3.200" /></>,
  eye: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18" /><path d="M10.600 6c.5-.1 1-.2 1.400-.2 6 0 9.500 6.200 9.500 6.200a17 17 0 0 1-3 3.700M6.600 7.600A16.700 16.700 0 0 0 2.500 12S6 18.200 12 18.200c1.500 0 2.800-.4 4-1" /><path d="M9.900 9.900a3 3 0 0 0 4.200 4.200" /></>,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  dot: <circle cx="12" cy="12" r="3" />,
  cart: <><path d="M2.500 3.500h2.300l2 11h10.500l2-8H6" /><circle cx="9.500" cy="19.500" r="1.300" /><circle cx="17" cy="19.500" r="1.300" /></>,
  clock: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7.500V12l3 2" /></>,
  circleCheck: <><circle cx="12" cy="12" r="8.500" /><path d="m8.500 12.200 2.500 2.500 4.500-5" /></>,
  circleX: <><circle cx="12" cy="12" r="8.500" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  box: <><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z" /><path d="m4 7 8 4 8-4M12 11v10" /></>,
  warn: <><path d="M12 4 2.800 19.500h18.400L12 4Z" /><path d="M12 10v4.500M12 17.300v.1" /></>,
  card: <><rect x="3" y="5.500" width="18" height="13" rx="2.500" /><path d="M3 10h18M7 15h3" /></>,
  search: <><circle cx="11" cy="11" r="6.500" /><path d="m20 20-4.200-4.200" /></>,
  heart: <path d="M12 20.200S3.500 15 3.500 9.300A4.800 4.800 0 0 1 12 6.600a4.800 4.800 0 0 1 8.500 2.700c0 5.700-8.500 10.900-8.500 10.900Z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
  chevronDown: <path d="m6.500 9.500 5.500 5.500 5.500-5.500" />,
  chevronRight: <path d="m9.500 6.500 5.500 5.500-5.500 5.500" />,
  arrowRight: <path d="M4 12h15M13 6l6 6-6 6" />,
  bell: <><path d="M6 9a6 6 0 1 1 12 0c0 4.200 1.500 5.700 2 6.700H4c.5-1 2-2.500 2-6.700Z" /><path d="M9.700 19a2.500 2.500 0 0 0 4.600 0" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  home: <><path d="M4 10.500 12 4l8 6.500" /><path d="M6 9.500V20h12V9.500" /></>
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 18,
  className,
  label,
  strokeWidth = 1.6
}: {
  name: IconName;
  size?: number;
  className?: string;
  label?: string;
  strokeWidth?: number;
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
      className={clsx("flex-none", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {PATHS[name]}
    </svg>
  );
}
