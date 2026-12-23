import { canHit, dentProfile, impact, rimFrom } from "./khuengImpact";
import { describe, expect, it } from "vitest";

import { khuengRackets } from "../configs/khuengRackets";

const spec = khuengRackets[0];
const centre = { x: 0, y: 0 };
const smash = { mainLbs: 26, crossLbs: 26, speed: 40, hit: centre };

describe("khuengImpact", () => {
    it("เวลาสัมผัสและความเร็วเด้งกลับตรงค่าที่ยึด", () => {
        const i = impact(spec, smash);
        expect(i.contactMs).toBeCloseTo(1.4);
        const t = i.contactMs;
        expect((i.at(t - 1e-5).shuttle - i.at(t).shuttle) / 1e-5).toBeCloseTo(20, 1);
    });

    it("depth คือจุดลึกสุดของการเคลื่อนที่จริง", () => {
        const i = impact(spec, smash);
        const deepest = Math.max(...Array.from({ length: 1400 }, (_, k) => i.at(k / 1000).strings));
        expect(i.depth).toBeCloseTo(deepest, 3);
    });

    it("เอ็นตึงขึ้นหรือตีใกล้กรอบ ยุบน้อยลงและลูกแตะสั้นลง", () => {
        const base = impact(spec, smash);
        [impact(spec, { ...smash, mainLbs: 32, crossLbs: 32 }), impact(spec, { ...smash, hit: { x: 60, y: 0 } })].forEach((i) => {
            expect(i.depth).toBeLessThan(base.depth);
            expect(i.contactMs).toBeLessThan(base.contactMs);
        });
        expect(impact(spec, { ...smash, speed: 10 }).depth).toBeCloseTo(base.depth / 4);
    });

    it("เอ็นไม่ทะลุลูกหลังลูกออก และนิ่งในที่สุด", () => {
        const i = impact(spec, smash);
        for (let ms = i.contactMs; ms < 12; ms += 0.01) {
            const { strings, shuttle } = i.at(ms);
            expect(strings).toBeGreaterThanOrEqual(shuttle - 1e-6);
        }
        expect(Math.abs(i.at(12).strings)).toBeLessThan(0.01);
    });

    it("โดนกลางไม่บิด โดนสองข้างบิดสวนทางกัน และเคลื่อนที่ต่อเนื่อง", () => {
        expect(impact(spec, smash).twist).toBe(0);
        const right = impact(spec, { ...smash, hit: { x: 50, y: 0 } });
        const left = impact(spec, { ...smash, hit: { x: -50, y: 0 } });
        expect(right.twist).toBeGreaterThan(0);
        expect(left.twist).toBeCloseTo(-right.twist, 5);
        const t = right.contactMs;
        expect(right.at(t + 1e-6).twist).toBeCloseTo(right.at(t).twist, 3);
    });

    it.each(khuengRackets.map((r) => [r.name, r] as const))("%s: ยุบเต็มที่จุดกระทบ และเอ็นที่กรอบไม่ขยับ", (_, r) => {
        const hit = { x: 25, y: -30 };
        const dent = dentProfile(r, hit);
        expect(dent(hit)).toBeCloseTo(1);
        expect(dent({ x: 0, y: r.headLength / 2 })).toBe(0);
        expect(rimFrom(r, centre)(0)).toBeCloseTo(r.headWidth / 2 - r.frameWidth, -1);
        expect(rimFrom(r, centre)(Math.PI / 2)).toBeCloseTo(r.headLength / 2 - r.frameWidth, 0);
        expect(canHit(r, hit)).toBe(true);
        expect(canHit(r, { x: r.headWidth / 2 - 12, y: 0 })).toBe(false);
    });
});
