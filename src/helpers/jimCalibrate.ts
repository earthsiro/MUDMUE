/**
 * คำนวณ offset จากการกดตามเมโทรนอม — pure
 *
 * รับเวลาที่กด (วินาที นับจากคลิกแรก) → จับคู่กับคลิกที่ใกล้สุด → ตัดช่วงนับเข้า (count-in)
 * และค่าที่หลุดไกล → ใช้ "มัธยฐาน" เป็น offset (ทนต่อการกดพลาดครั้งสองครั้งมากกว่าค่าเฉลี่ย)
 */

export const CALIBRATE_BPM = 100;
export const CALIBRATE_BEATS = 36;
/** กี่คลิกแรกที่ไม่นับ — ให้หูจับจังหวะได้ก่อน */
export const CALIBRATE_COUNT_IN = 4;
/** ต้องกดถูกจังหวะอย่างน้อยเท่านี้ครั้งถึงจะสรุปผล */
export const CALIBRATE_MIN_TAPS = 12;
const MAX_DEVIATION = 0.22;

export interface CalibrationResult {
    /** offset ที่แนะนำ (ms) — บวก = คุณกดช้ากว่าเสียง */
    offsetMs: number;
    /** ความสม่ำเสมอ: ครึ่งหนึ่งของการกดคลาดจากค่ากลางไม่เกินเท่านี้ (ms) */
    spreadMs: number;
    used: number;
}

export const tapDelta = (tapTime: number, beatSec: number): { beat: number; delta: number } => {
    const beat = Math.round(tapTime / beatSec);
    return { beat, delta: tapTime - beat * beatSec };
};

const median = (values: number[]): number => {
    const s = [...values].sort((a, b) => a - b);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export const computeCalibration = (
    taps: number[],
    beatSec: number = 60 / CALIBRATE_BPM,
    countIn: number = CALIBRATE_COUNT_IN
): CalibrationResult | null => {
    const deltas: number[] = [];
    const seen = new Set<number>();
    for (const t of taps) {
        const { beat, delta } = tapDelta(t, beatSec);
        if (beat < countIn || Math.abs(delta) > MAX_DEVIATION || seen.has(beat)) continue;
        seen.add(beat);
        deltas.push(delta);
    }
    if (deltas.length < CALIBRATE_MIN_TAPS) return null;

    // รอบสอง: ตัดค่าที่ห่างจากมัธยฐานเกิน 3 เท่าของ MAD
    const m1 = median(deltas);
    const mad = median(deltas.map((d) => Math.abs(d - m1))) || 0.005;
    const kept = deltas.filter((d) => Math.abs(d - m1) <= mad * 3 + 0.01);
    const m2 = median(kept);
    const spread = median(kept.map((d) => Math.abs(d - m2)));
    return {
        offsetMs: Math.round((m2 * 1000) / 5) * 5,
        spreadMs: Math.round(spread * 1000),
        used: kept.length,
    };
};
