import { daysBetween, remainingTension, stringPitch } from "./khuengTension";
import { describe, expect, it } from "vitest";

describe("khuengTension", () => {
    it("เสียงตรงค่าอ้างอิงที่ 26 lbs และแหลมขึ้นเมื่อตึงขึ้น", () => {
        expect(stringPitch(26)).toBeCloseTo(1135);
        expect(stringPitch(30)).toBeGreaterThan(stringPitch(26));
    });

    it("หย่อนเร็ววันแรกแล้วช้าลง และช่วงครอบค่ากลาง", () => {
        const lost = (d: number) => 100 - remainingTension(100, d).likely;
        expect(lost(0)).toBe(0);
        expect(lost(1)).toBeCloseTo(8, 0);
        expect(lost(30)).toBeGreaterThan(lost(7));
        expect(lost(30) - lost(29)).toBeLessThan(0.2);
        const { low, likely, high } = remainingTension(26, 14);
        expect(low).toBeLessThan(likely);
        expect(high).toBeGreaterThan(likely);
        expect(remainingTension(26, 3650).low).toBeGreaterThan(15);
    });

    it("นับวันข้ามเดือน และไม่รับวันที่เสียหรืออนาคต", () => {
        expect(daysBetween("2026-02-27", "2026-03-01")).toBe(2);
        expect(daysBetween("2026-12-23", "2026-12-23")).toBe(0);
        expect(daysBetween("2026-12-24", "2026-12-23")).toBeNull();
        expect(daysBetween("", "2026-12-23")).toBeNull();
    });
});
