/**
 * ไอคอนเส้นของแต่ละแอป + ไอคอนของ navbar — ใช้แทน emoji เดิมบนหน้าแรก
 * (emoji หน้าตาต่างกันทุกระบบ และสีของมันคุมไม่ได้)
 */

interface IconProps {
    size?: number;
    className?: string;
}

const Svg = ({ size = 24, className, children }: IconProps & { children: React.ReactNode }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
    >
        {children}
    </svg>
);

/** Chok — สุ่มจับคู่ */
export const IconShuffle = (p: IconProps) => (
    <Svg {...p}>
        <polyline points="16 3 21 3 21 8" />
        <line x1="4" y1="20" x2="21" y2="3" />
        <polyline points="21 16 21 21 16 21" />
        <line x1="15" y1="15" x2="21" y2="21" />
        <line x1="4" y1="4" x2="9" y2="9" />
    </Svg>
);

/** Han — บิล */
export const IconReceipt = (p: IconProps) => (
    <Svg {...p}>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
    </Svg>
);

/** Chim — หมุดแผนที่ */
export const IconMapPin = (p: IconProps) => (
    <Svg {...p}>
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
    </Svg>
);

/** Jim — โน้ตเพลง */
export const IconMusic = (p: IconProps) => (
    <Svg {...p}>
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
    </Svg>
);

/** WuWa — โล่ (ทัวร์นาเมนต์) */
export const IconShield = (p: IconProps) => (
    <Svg {...p}>
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </Svg>
);

/** Story Book */
export const IconBook = (p: IconProps) => (
    <Svg {...p}>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </Svg>
);

export const IconHome = (p: IconProps) => (
    <Svg {...p}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
    </Svg>
);

export const IconMenu = (p: IconProps) => (
    <Svg {...p}>
        <line x1="4" y1="7" x2="20" y2="7" />
        <line x1="4" y1="12" x2="20" y2="12" />
        <line x1="4" y1="17" x2="20" y2="17" />
    </Svg>
);

export const IconClose = (p: IconProps) => (
    <Svg {...p}>
        <line x1="6" y1="6" x2="18" y2="18" />
        <line x1="18" y1="6" x2="6" y2="18" />
    </Svg>
);

export const IconPlus = (p: IconProps) => (
    <Svg {...p}>
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
    </Svg>
);

export const IconSearch = (p: IconProps) => (
    <Svg {...p}>
        <circle cx="11" cy="11" r="7" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </Svg>
);

export const IconPencil = (p: IconProps) => (
    <Svg {...p}>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
    </Svg>
);

export const IconTrash = (p: IconProps) => (
    <Svg {...p}>
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
        <path d="M10 11v6" />
        <path d="M14 11v6" />
        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </Svg>
);

/** ไปที่ตำแหน่งปัจจุบัน (เป้าเล็ง) */
export const IconLocate = (p: IconProps) => (
    <Svg {...p}>
        <circle cx="12" cy="12" r="7" />
        <circle cx="12" cy="12" r="2.5" />
        <line x1="12" y1="1" x2="12" y2="4" />
        <line x1="12" y1="20" x2="12" y2="23" />
        <line x1="1" y1="12" x2="4" y2="12" />
        <line x1="20" y1="12" x2="23" y2="12" />
    </Svg>
);

export const IconList = (p: IconProps) => (
    <Svg {...p}>
        <line x1="9" y1="6" x2="20" y2="6" />
        <line x1="9" y1="12" x2="20" y2="12" />
        <line x1="9" y1="18" x2="20" y2="18" />
        <circle cx="4.5" cy="6" r="1" />
        <circle cx="4.5" cy="12" r="1" />
        <circle cx="4.5" cy="18" r="1" />
    </Svg>
);

/** Chop — ดาว (ที่หนึ่งในใจ) */
export const IconStar = (p: IconProps) => (
    <Svg {...p}>
        <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />
    </Svg>
);

/** ไม้แบด */
export const IconRacket = (p: IconProps) => (
    <Svg {...p}>
        <ellipse cx="14.5" cy="8.5" rx="5" ry="6.2" transform="rotate(40 14.5 8.5)" />
        <path d="M10.4 13.3L3.5 20.5M11.6 5.6l6 5.4M14.6 3.6l4 3.6M17.6 5l-6.4 7M13.6 4.2L10 8.4" />
    </Svg>
);

/** แชร์เป็นรูป */
export const IconImage = (p: IconProps) => (
    <Svg {...p}>
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <circle cx="9" cy="10" r="1.6" />
        <path d="M21 16l-5-5-8 8" />
    </Svg>
);

export const IconChevronRight = (p: IconProps) => (
    <Svg {...p}>
        <path d="M9 5l7 7-7 7" />
    </Svg>
);

export const IconChevronLeft = (p: IconProps) => (
    <Svg {...p}>
        <path d="M15 5l-7 7 7 7" />
    </Svg>
);
