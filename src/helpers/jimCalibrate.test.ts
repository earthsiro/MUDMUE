import { CALIBRATE_MIN_TAPS, computeCalibration, tapDelta } from "./jimCalibrate";
import { describe, expect, it } from "vitest";

const BEAT = 0.6;
const tapsWith = (offset: number, count = 30, jitter: number[] = [0.008, -0.008, 0.003, -0.003]) =>
    Array.from({ length: count }, (_, i) => i * BEAT + offset + jitter[i % jitter.length]);

describe("tapDelta", () => {
    it("จับคู่กับคลิกที่ใกล้สุด", () => {
        expect(tapDelta(1.25, 0.6)).toEqual({ beat: 2, delta: expect.closeTo(0.05, 6) });
        expect(tapDelta(1.15, 0.6).beat).toBe(2);
    });
});

describe("computeCalibration", () => {
    it("กดช้ากว่าเสียง 60 ms สม่ำเสมอ → แนะนำ +60", () => {
        const r = computeCalibration(tapsWith(0.06), BEAT)!;
        expect(r.offsetMs).toBe(60);
        expect(r.spreadMs).toBeLessThan(15);
    });

    it("กดเร็วกว่า → ค่าติดลบ", () => {
        expect(computeCalibration(tapsWith(-0.035), BEAT)!.offsetMs).toBe(-35);
    });

    it("ไม่นับช่วงนับเข้า และไม่สนการกดพลาดไม่กี่ครั้ง", () => {
        const taps = tapsWith(0.04);
        taps[0] = 0.25; // ช่วงนับเข้า
        taps[10] = 10 * BEAT + 0.19; // พลาด
        taps[20] = 20 * BEAT - 0.15;
        // ปัดทีละ 5 ms — ค่ากลางจริงหลังตัดสองครั้งที่พลาดอยู่ราว 37–40
        expect(Math.abs(computeCalibration(taps, BEAT)!.offsetMs - 40)).toBeLessThanOrEqual(5);
    });

    it("กดซ้ำในคลิกเดียวกันนับครั้งเดียว", () => {
        const taps = [...tapsWith(0.02), ...tapsWith(0.15)];
        const r = computeCalibration(taps, BEAT)!;
        expect(r.used).toBeLessThanOrEqual(30);
    });

    it("กดน้อยเกินไป = ยังสรุปไม่ได้", () => {
        expect(computeCalibration(tapsWith(0.02, 4 + CALIBRATE_MIN_TAPS - 1), BEAT)).toBeNull();
    });
});
