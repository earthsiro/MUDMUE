/**
 * แปลง performance.now() (ms) → เวลาเสียง (วินาที) แบบเรียบ — pure เทสได้
 *
 * เก็บแค่ส่วนต่าง `offset = เวลาเสียง − perf/1000` แล้วค่อย ๆ ขยับเข้าหาค่าที่วัดได้ทุกเฟรม
 * (low-pass) → ค่าที่วัดแกว่ง ±5 ms ไม่ทำให้ภาพสั่น
 * ถ้าคลาดเกิน SNAP (เช่น เพิ่งเริ่ม/เพิ่งเล่นต่อหลังหยุด/เสียงสะดุด) กระโดดไปค่าจริงทันที
 */

const SMOOTHING = 0.06;
const SNAP = 0.04;

export interface SmoothedMapping {
    update: (perfMs: number, measuredAudioTime: number) => void;
    at: (perfMs: number) => number;
    ready: () => boolean;
    reset: () => void;
}

export const createSmoothedMapping = (smoothing = SMOOTHING, snap = SNAP): SmoothedMapping => {
    let offset: number | null = null;
    return {
        update: (perfMs, measured) => {
            const target = measured - perfMs / 1000;
            if (offset === null || Math.abs(target - offset) > snap) offset = target;
            else offset += (target - offset) * smoothing;
        },
        at: (perfMs) => perfMs / 1000 + (offset ?? 0),
        ready: () => offset !== null,
        reset: () => {
            offset = null;
        },
    };
};
