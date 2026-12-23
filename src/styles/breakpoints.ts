/** จุดตัดขนาดจอชุดเดียวของทั้งเว็บ: มือถือ ≤600 · แท็บเล็ต ≤900 · ที่เหลือคือจอคอม */
export const breakpoints = {
    tablet: 900,
    mobile: 600,
} as const;

/** media query สำเร็จรูป — `${media.mobile} { ... }` ใน styled-components */
export const media = {
    mobile: `@media (max-width: ${breakpoints.mobile}px)`,
    tablet: `@media (max-width: ${breakpoints.tablet}px)`,
    desktop: `@media (min-width: ${breakpoints.tablet + 1}px)`,
} as const;
