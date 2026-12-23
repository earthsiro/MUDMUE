/** ความเร็วลูกเทียบกับไม้ (m/s) — ค่าสมมติให้เห็นความต่าง */
export const SHOTS = [
    { speed: 10, label: "แตะเบา" },
    { speed: 25, label: "ตีโด่ง" },
    { speed: 40, label: "ตบ" },
];

/** ช่วงความตึงที่ปรับได้ */
export const LBS = { min: 18, max: 35, step: 0.5 };

/** เสียงของ B ตามหลัง A ให้หูแยกออก (วินาที) */
export const SECOND_SOUND_S = 0.6;

export const mm = (v: number) => `${v > 0.005 ? "+" : ""}${(Math.abs(v) < 0.005 ? 0 : v).toFixed(2)} mm`;
