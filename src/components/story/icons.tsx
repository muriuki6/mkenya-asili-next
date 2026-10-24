import type { ReactNode } from "react";

type P = { className?: string };
const base = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true
};
function wrap(d: ReactNode) {
  function Icon({ className }: P) {
    return (
      <svg {...base} className={className}>
        {d}
      </svg>
    );
  }
  return Icon;
}

export const IconHome = wrap(<><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></>);
export const IconUser = wrap(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>);
export const IconSpark = wrap(<><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 17v4M17 19h4" /></>);
export const IconHeart = wrap(<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" />);
export const IconGift = wrap(<><rect x="3" y="9" width="18" height="4" /><path d="M5 13v8h14v-8M12 9v12M12 9c-3 0-5-3-3-4s3 2 3 4zm0 0c3 0 5-3 3-4s-3 2-3 4z" /></>);
export const IconMap = wrap(<><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" /><path d="M9 4v14M15 6v14" /></>);
export const IconShare = wrap(<><circle cx="18" cy="5" r="2.4" /><circle cx="6" cy="12" r="2.4" /><circle cx="18" cy="19" r="2.4" /><path d="M8.1 10.8l7.8-4.4M8.1 13.2l7.8 4.4" /></>);
export const IconNfc = wrap(<><path d="M8 6c3 3.5 3 8.5 0 12" /><path d="M12 4c4.5 4.5 4.5 11.5 0 16" /><path d="M16 2c6 6 6 14 0 20" /></>);
export const IconPin = wrap(<><path d="M12 21s7-6.1 7-11a7 7 0 10-14 0c0 4.9 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>);
export const IconCheck = wrap(<path d="M5 12.5l4.5 4.5L19 7.5" />);
export const IconCopy = wrap(<><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 012-2h9" /></>);
export const IconDoc = wrap(<><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>);
export const IconArrow = wrap(<path d="M4 12h15M14 6l6 6-6 6" />);
export const IconBack = wrap(<path d="M20 12H5M11 6l-6 6 6 6" />);
export const IconInfo = wrap(<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.1" /></>);
