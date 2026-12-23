/**
 * Design tokens ของทั้งเว็บ — ทิศทาง "B · การ์ดโปร่งแสง" (เลือกเมื่อ 2026-11-25)
 *
 * ที่มา: ยก token ของ Chok (`chok.styles.ts`, ตามสเปก UX Design Review) ขึ้นมาเป็นของกลาง
 * แล้วเพิ่มค่าของทิศทาง B: มุมโค้งใหญ่ขึ้น เงานุ่ม พื้นหลังม่วงอ่อน การ์ดกระจกฝ้า ฟอนต์ Noto Sans Thai
 *
 * กติกาของสี (ห้ามเปลี่ยนโดยไม่ตัดสินใจร่วมกัน):
 * - น้ำเงิน `primary` = ปุ่มหลัก/สีเน้นเดียวของหน้า
 * - ชมพูเข้ม `danger` = ลบ/อันตรายเท่านั้น — ตัวหนังสือขาวบนชมพูอ่านยาก ห้ามใช้เป็นพื้นปุ่มทั่วไป
 * - ม่วงอ่อน/ชมพูอ่อน = ของตกแต่ง (พื้นหลัง วงเบลอ อวาตาร์) ไม่ใช่สีแอ็กชัน
 *
 * ไม่ใช้กับ: ธีมมืดของ WuWa และหน้าเล่น/เปียโนของ Jim (ตั้งใจให้ต่าง)
 */

/** สีแบรนด์ดิบ — ค่าเดียวกับตัวแปร `--brand-*` ใน `index.css` */
export const brand = {
    blue: "#0000ff",
    blueSoft: "#6a6aff",
    pink: "#ff1493",
    pinkSoft: "#ff89c9",
    lilac: "#cacaf0",
    pinkBg: "#fbc0e0",
    ink: "#1e1e28",
} as const;

/** สีตามบทบาท — component ควรใช้ชุดนี้ ไม่ใช่ `brand` ตรงๆ */
export const color = {
    /* --- action ------------------------------------------------------ */
    primary: brand.blue,
    primaryHover: "#1a1aff",
    primaryActive: "#0000cc",
    primaryTint: "#e9e9ff",
    primaryTintStrong: "#d5d5ff",
    danger: brand.pink,
    /** ชมพูอ่อนเกินจะเป็นตัวหนังสือบนพื้นขาว — ใช้คู่นี้แทน */
    dangerInk: "#c00d70",
    dangerTint: "#fdeaf3",
    dangerTintStrong: "#fbd9e9",
    /** พื้นปุ่มลบ (ใช้ `dangerInk` เป็นพื้น) ตอน hover / กด */
    dangerHover: "#a80b62",
    dangerActive: "#900954",
    /** ตัวหนังสือ/ไอคอนบนพื้นทึบ (น้ำเงิน, ชมพูเข้ม, ink) */
    onPrimary: "#ffffff",

    /* --- สถานะ ------------------------------------------------------- */
    /** สำเร็จ/พร้อมใช้ — เขียวเข้มพอเป็นตัวหนังสือบนขาว (≥ 4.5:1) */
    success: "#13804b",
    warnBg: "#fff8e6",
    warnLine: "#f0d089",
    warnInk: "#7a5a10",

    /* --- neutral ----------------------------------------------------- */
    ink: brand.ink,
    inkSoft: "#3a3849",
    /** ตัวหนังสือรอง — ผ่าน 4.5:1 ทั้งบนขาวและบน `page` */
    muted: "#5f5d6d",
    /** ตัวหนังสือจางสุด (placeholder, คำอธิบายเล็ก) — ≥ 4.5:1 บนขาว, page และ hover */
    subtle: "#6c6a7c",
    line: "#e2e0ea",
    /** ขอบช่องกรอก/ชิป/ปุ่มรอง — ต้องเห็นชัดกว่า `line` (ขอบของ control ≥ 3:1 กับพื้นไม่ได้ แต่ต้องมองออก) */
    lineStrong: "#c9c9d6",
    /** ขอบช่องกรอกข้อความ — ≥ 3:1 กับพื้นขาวและพื้น `page` (WCAG 1.4.11) */
    inputBorder: "#85839a",
    inputBorderHover: "#5f5d6d",
    lineHover: "#a9a8c4",
    lineSoft: "#f0eef5",
    surface: "#ffffff",
    surfaceAlt: "#fbfbfd",
    hover: "#f4f4f8",
    pressed: "#eceaf2",
    disabledBg: "#f1f0f5",
    disabledInk: "#a9a7ba",
    /** พื้นมืดหลังหน้าต่าง/เมนูเลื่อน/ตัวโหลด */
    scrim: "rgba(30, 30, 40, 0.36)",

    /* --- พื้นหลังหน้า (ทิศทาง B) ------------------------------------ */
    /** พื้นหน้าเว็บ: ม่วงอ่อนมาก ให้การ์ดขาว/กระจกลอยขึ้นมา */
    page: "#f3f2fb",
    /** วงสีเบลอตกแต่งพื้นหลัง */
    blobLilac: brand.lilac,
    blobPink: brand.pinkBg,
} as const;

export const radius = {
    /** chip, ช่องกรอกเล็ก */
    sm: "8px",
    /** ช่องกรอก, segmented */
    md: "12px",
    /** การ์ด/section */
    lg: "20px",
    /** การ์ดเด่น เช่นยอดรวม */
    xl: "28px",
    pill: "999px",
} as const;

export const shadow = {
    /** การ์ดทั่วไป — นุ่มมาก แค่ให้ลอยจากพื้น */
    card: "0 8px 24px rgba(30, 30, 40, 0.06)",
    /** ของที่ยกขึ้นมา: เมนูลอย, การ์ดตอนลาก */
    raised: "0 12px 32px rgba(30, 30, 40, 0.12)",
    /** การ์ดสีน้ำเงินทึบ */
    primary: "0 12px 32px rgba(0, 0, 255, 0.22)",
    /** วงเรืองรอบช่องกรอกตอนโฟกัส (เสริม outline ไม่ใช่แทน) */
    focus: "0 0 0 3px rgba(0, 0, 255, 0.18)",
    focusDanger: "0 0 0 3px rgba(255, 20, 147, 0.2)",
    /** ขอบบางๆ ให้ของสีอ่อนไม่จมหายไปในพื้น */
    hairline: "inset 0 0 0 1px rgba(30, 30, 40, 0.06)",
} as const;

/** กระจกฝ้า — ใช้บนพื้น `color.page` ที่มีวงเบลอ (บนพื้นขาวล้วนจะดูเป็นการ์ดขาวธรรมดา) */
export const glass = {
    bg: "rgba(255, 255, 255, 0.62)",
    bgStrong: "rgba(255, 255, 255, 0.82)",
    border: "rgba(255, 255, 255, 0.95)",
    /** ปุ่มกลม/ปุ่มโปร่งตอน hover บนพื้นกระจก */
    hover: "rgba(255, 255, 255, 0.8)",
    blur: "blur(16px)",
} as const;

/**
 * พื้นการ์ดในหน้าแอป (Chok/Han/Jim) — ขาวเกือบทึบให้วงเบลอด้านหลังซึมผ่านนิดเดียว
 * ตั้งใจไม่ใส่ `backdrop-filter`: มันทำให้ลูกที่เป็น `position: fixed` (เช่นป้ายที่กำลังลากในคอร์ท Han)
 * อ้างตำแหน่งจากการ์ดแทนจอ — ใช้ blur ได้แค่กับของที่ไม่มีลูกแบบนั้น (navbar, การ์ดหน้าแรก)
 */
export const cardSurface = `
    background: ${glass.bgStrong};
    border: 1px solid ${glass.border};
    box-shadow: ${shadow.card};
`;

/** ความกว้างสูงสุด — เนื้อหาหน้า (รวม padding ข้างละ 24px) ให้ขอบตรงกับ navbar บนจอกว้าง */
export const layout = {
    navMax: "1280px",
    pageMax: "1328px",
} as const;

export const font = {
    /** Noto Sans Thai มีตัวละตินในตัว — Noto Sans เป็นสำรองกรณีโหลดไม่ทัน */
    family: "'Noto Sans Thai', 'Noto Sans', system-ui, sans-serif",
    /** หัวข้อแบบใบเมนูร้านอาหาร (Chop) — ใช้กับหัวข้อ/เลขคอร์สเท่านั้น ไม่ใช้กับเนื้อความ */
    serif: "'Noto Serif Thai', 'Noto Sans Thai', serif",
} as const;

/** ปุ่ม/ช่องที่นิ้วกดต้องไม่เล็กกว่านี้ */
export const tap = "44px";

export const focusRing = `3px solid ${color.primary}`;

export const theme = { brand, color, radius, shadow, glass, layout, font, tap, focusRing } as const;
