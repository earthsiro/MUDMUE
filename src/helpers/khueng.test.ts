import { deformPoint, frameDeform, headOutline, shapeDeform, stringLines, sweetSpot, widthDeltaAt } from "./khueng";
import { describe, expect, it } from "vitest";

import { khuengRackets } from "../configs/khuengRackets";

const spec = khuengRackets[0];

describe("khueng", () => {
    it("ตรงกับผลทดลองอ้างอิงที่ 28 lbs", () => {
        const square = frameDeform(28, 28);
        expect(square).toEqual({ length: 0, bottom: 1, middle: -1, top: -1.8 });
        const yonex = frameDeform(28, 30.8);
        expect(yonex.middle).toBeCloseTo(-1.5);
        expect(yonex.bottom).toBeCloseTo(0);
        expect(yonex.top).toBeCloseTo(-1.8);
    });

    it("โค้งความกว้างผ่านค่าล่าง/กลาง/บน", () => {
        const d = frameDeform(28, 28);
        expect(widthDeltaAt(d, -0.6)).toBeCloseTo(d.bottom);
        expect(widthDeltaAt(d, 0)).toBeCloseTo(d.middle);
        expect(widthDeltaAt(d, 0.6)).toBeCloseTo(d.top);
    });

    it("จุดขอบซ้าย-ขวาขยับรวมกันเท่ากับความกว้างที่เปลี่ยน", () => {
        const d = frameDeform(28, 28);
        const edge = spec.headWidth / 2;
        const right = deformPoint({ x: edge, y: 0 }, spec, d);
        const left = deformPoint({ x: -edge, y: 0 }, spec, d);
        expect(right.x - left.x - spec.headWidth).toBeCloseTo(-1);
    });

    it("ทรงตรงกับที่วัดมาเมื่อปรับเท่าความตึงของไม้จริง", () => {
        const d = shapeDeform(spec, spec.strungLbs, spec.strungLbs, 1);
        Object.values(d).forEach((v) => expect(v).toBeCloseTo(0));
        // ก่อนขึง กลางหัวกว้างกว่าตอนวัด
        expect(shapeDeform(spec, 26, 26, 0).middle).toBeGreaterThan(0);
    });

    it("ขนาดหัวตรงกับที่วัด (คลาดไม่เกิน 2 mm)", () => {
        const pts = headOutline(spec);
        const size = (k: "x" | "y") => Math.max(...pts.map((p) => p[k])) - Math.min(...pts.map((p) => p[k]));
        expect(Math.abs(size("x") + spec.frameWidth - spec.headWidth)).toBeLessThan(2);
        expect(size("y") + spec.frameWidth).toBeCloseTo(spec.headLength);
    });

    it("ความยาวรวมเท่าสเปกไม้ 675 mm", () => {
        expect(spec.headLength + spec.shaftLength + spec.coneLength + spec.gripLength).toBe(675);
    });

    it("จำนวนเอ็นตรงสเปกและไม่มีพิกัดเสีย", () => {
        const lines = stringLines(spec);
        expect(lines.filter((l) => l.kind === "main")).toHaveLength(spec.mains);
        expect(lines.filter((l) => l.kind === "cross")).toHaveLength(spec.crosses);
        expect(lines.every((l) => [l.from.x, l.from.y, l.to.x, l.to.y].every(Number.isFinite))).toBe(true);
    });

    it("sweet spot หดเมื่อเอ็นตึงขึ้น และค่อนไปทางยอดหัว", () => {
        expect(sweetSpot(spec, 30, 30).radiusX).toBeLessThan(sweetSpot(spec, 22, 22).radiusX);
        expect(sweetSpot(spec, 26, 26).y).toBeGreaterThan(0);
    });
});
