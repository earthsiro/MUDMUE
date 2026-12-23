import type { Point } from "./khueng";

/** วงแหวนปรับความตึงรอบหัวไม้: เริ่มล่างซ้าย วนตามเข็มไปล่างขวา เว้นช่องให้ก้าน (mm, เรเดียน) */
export const DIAL = { radius: 150, start: Math.PI * 1.25, sweep: Math.PI * 1.5, grab: 20 };

export interface Range {
    min: number;
    max: number;
    step: number;
}

export const dialAngle = (value: number, { min, max }: Range) =>
    DIAL.start - ((value - min) / (max - min)) * DIAL.sweep;

export const onDialTrack = (p: Point, range: Range) => {
    const near = Math.abs(Math.hypot(p.x, p.y) - DIAL.radius) < DIAL.grab;
    const past = (DIAL.start - Math.atan2(p.y, p.x) + Math.PI * 4) % (Math.PI * 2);
    // เผื่อปลายสองข้างให้จับปุ่มที่ค่าต่ำสุด/สูงสุดได้
    return near && (past < DIAL.sweep + 0.15 || past > Math.PI * 2 - 0.15) && range.max > range.min;
};

/** ค่าที่จุด p ชี้ — ลากข้ามช่องล่างแล้วไม่กระโดดจากต่ำสุดไปสูงสุด */
export const dialValue = (p: Point, range: Range, current: number) => {
    const { min, max, step } = range;
    const turn = Math.PI * 2;
    let t = ((DIAL.start - Math.atan2(p.y, p.x) + turn * 2) % turn) / DIAL.sweep;
    if (t > 1) t = t - 1 < (turn / DIAL.sweep - 1) / 2 ? 1 : 0;
    const value = min + Math.round((t * (max - min)) / step) * step;
    return Math.abs(value - current) > (max - min) / 2 ? current : value;
};
