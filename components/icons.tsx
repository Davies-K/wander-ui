type P = { size?: number };
const base = (size = 18) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const Logo = ({ size = 26 }: P) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
    <circle cx="16" cy="16" r="15" fill="var(--color-logo-face)" />
    <path d="M16 5 L19.5 16 L16 27 L12.5 16 Z" fill="var(--color-logo-needle)" />
    <path d="M16 5 L19.5 16 L12.5 16 Z" fill="#ff5a36" />
    <circle cx="16" cy="16" r="2.2" fill="var(--color-logo-face)" />
  </svg>
);

export const Search = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);
export const Plus = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const Close = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const Check = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M12 1.5l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3.1-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3.1-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3.1 3.2.1Z" fill="currentColor" />
    <path d="m8 12.3 2.7 2.6L16.2 9.4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const Cards = ({ size }: P) => (
  <svg {...base(size)}>
    <rect x="5" y="5" width="14" height="6" rx="1.5" />
    <rect x="5" y="13" width="14" height="6" rx="1.5" />
  </svg>
);
export const ListIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M6 7h12M6 12h12M6 17h12" />
  </svg>
);
export const Chat = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4A8 8 0 1 1 20 12Z" />
    <path d="M9 11h.01M12 11h.01M15 11h.01" />
  </svg>
);
export const Compass = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" fill="currentColor" />
  </svg>
);
export const Tag = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M3 12V4h8l9 9-8 8-9-9Z" />
    <circle cx="7.5" cy="8.5" r="1.3" />
  </svg>
);
export const Ticket = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M4 8a2 2 0 0 0 0 4v0a2 2 0 0 1 0 4v2h16v-2a2 2 0 0 1 0-4 2 2 0 0 1 0-4V6H4v2Z" transform="rotate(-20 12 12)" />
  </svg>
);
export const Plane = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M10.5 13.5 3 11l1.5-1.5 8 .5 4-4c1-1 2.8-1.3 3.4-.7.6.6.3 2.4-.7 3.4l-4 4 .5 8L14 22l-2.5-7.5" />
  </svg>
);
export const Pin = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M12 21s-7-6.2-7-12a7 7 0 1 1 14 0c0 5.8-7 12-7 12Z" />
    <circle cx="12" cy="9" r="2.5" />
  </svg>
);
export const Clock = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
export const Heart = ({ size, filled }: P & { filled?: boolean }) => (
  <svg {...base(size)} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
  </svg>
);
export const MapIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
    <path d="M9 4v14M15 6v14" />
  </svg>
);
export const Arrow = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export const ChevronRight = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);
export const ChevronDown = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
export const Back = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M15 18 9 12l6-6" />
  </svg>
);
export const Share = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
);
export const Calendar = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </svg>
);
export const Swap = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="M7 7h12l-3-3M17 17H5l3 3" />
  </svg>
);
export const Minus = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="M5 12h14" />
  </svg>
);
export const Send = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </svg>
);
export const Edit = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="M12 20h8M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);
export const Copy = ({ size = 14 }: P) => (
  <svg {...base(size)}>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </svg>
);
export const Globe = ({ size = 14 }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
);
export const Bed = ({ size = 15 }: P) => (
  <svg {...base(size)}>
    <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" />
    <circle cx="7" cy="11" r="1.6" />
  </svg>
);
export const Fork = ({ size = 15 }: P) => (
  <svg {...base(size)}>
    <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 2-3 5s1 4 3 4v9" />
  </svg>
);
export const Music = ({ size = 15 }: P) => (
  <svg {...base(size)}>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="17" cy="16" r="3" />
  </svg>
);
export const Stop = ({ size = 12 }: P) => (
  <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden>
    <rect width="12" height="12" rx="2.5" fill="currentColor" />
  </svg>
);
export const Ticket2 = ({ size = 28 }: P) => (
  <svg {...base(size)} strokeWidth={1.4}>
    <path d="M3 9a2 2 0 0 0 0 4v3h18v-3a2 2 0 0 1 0-4V6H3v3Z" transform="rotate(-25 12 12)" />
  </svg>
);
export const Navigate = ({ size = 14 }: P) => (
  <svg {...base(size)}>
    <path d="M3 11 21 3l-8 18-2-8-8-2Z" />
  </svg>
);
export const Sun = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
  </svg>
);
export const Moon = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
  </svg>
);
export const Tram = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <rect x="5" y="4" width="14" height="13" rx="3" />
    <path d="M5 11h14M9 4V2.5h6V4M8 20l1.5-3M16 20l-1.5-3" />
    <circle cx="9" cy="14" r=".6" fill="currentColor" />
    <circle cx="15" cy="14" r=".6" fill="currentColor" />
  </svg>
);
export const Shield = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);
export const Live = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="2.5" />
    <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" />
  </svg>
);
