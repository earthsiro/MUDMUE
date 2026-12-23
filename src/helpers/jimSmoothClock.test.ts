import { describe, expect, it } from "vitest";

import { createSmoothedMapping } from "./jimSmoothClock";

/** จำลองเวลาเสียงที่เบราว์เซอร์รายงาน: อัปเดตเป็นก้อนทุก 10 ms + แกว่ง ±4 ms */
const measuredAt = (perfMs: number, trueOffset: number, i: number) => {
    const stepped = Math.floor(perfMs / 10) * 10;
    const jitter = [0.004, -0.003, 0.002, -0.004, 0.001][i % 5];
    return stepped / 1000 + trueOffset + jitter;
};

describe("createSmoothedMapping", () => {
    it("เฟรมละ 16.7 ms → เวลาที่ได้เดินสม่ำเสมอ (ภาพไม่สั่น) และไม่ถอยหลัง", () => {
        const m = createSmoothedMapping();
        const trueOffset = 12.345;
        const outs: number[] = [];
        for (let i = 0; i < 600; i++) {
            const now = 1000 + i * (1000 / 60);
            m.update(now, measuredAt(now, trueOffset, i));
            outs.push(m.at(now));
        }
        const steps = outs.slice(120).map((v, i, arr) => (i > 0 ? v - arr[i - 1] : 1 / 60)).slice(1);
        for (const s of steps) {
            expect(s).toBeGreaterThan(0);
            // ก้าวต่อเฟรมคลาดจาก 16.7 ms ไม่เกิน 0.5 ms (ถ้าใช้ค่าดิบจะแกว่งเป็นหลายมิลลิวินาที)
            expect(Math.abs(s - 1 / 60)).toBeLessThan(0.0005);
        }
    });

    it("ค่าที่ได้ตรงกับเวลาเสียงจริง (เฉลี่ยคลาดไม่เกิน 6 ms)", () => {
        const m = createSmoothedMapping();
        const trueOffset = 3.21;
        let err = 0;
        let n = 0;
        for (let i = 0; i < 600; i++) {
            const now = 500 + i * (1000 / 60);
            m.update(now, measuredAt(now, trueOffset, i));
            if (i > 120) {
                err += Math.abs(m.at(now) - (now / 1000 + trueOffset));
                n++;
            }
        }
        expect(err / n).toBeLessThan(0.006);
    });

    it("คลาดมาก (เช่นเพิ่งเล่นต่อหลังหยุด) → กระโดดไปค่าจริงทันที", () => {
        const m = createSmoothedMapping();
        m.update(0, 1);
        m.update(16, 1.016);
        m.update(32, 5.032);
        expect(m.at(32)).toBeCloseTo(5.032, 6);
    });

    it("reset แล้วต้องวัดใหม่ก่อนใช้", () => {
        const m = createSmoothedMapping();
        m.update(0, 1);
        expect(m.ready()).toBe(true);
        m.reset();
        expect(m.ready()).toBe(false);
    });
});
