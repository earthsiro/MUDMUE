import type { RacketSpec } from "../configs/khuengRackets";

/** จุดบนหน้าไม้ (mm) — จุดกำเนิดอยู่กลางหัว, +y ไปทางยอดหัว */
export interface Point {
    x: number;
    y: number;
}

export interface FrameDeform {
    length: number;
    bottom: number;
    middle: number;
    top: number;
}

const REFERENCE_LBS = 28;

/**
 * ขนาดหัวที่เปลี่ยนไป (mm, ลบ = หด) — แบบจำลองเส้นตรงโดยประมาณ ไม่ใช่ค่าวัดของรุ่นใดรุ่นหนึ่ง
 *
 * ยึดจากผลทดลองใน BadmintonCentral (thread 188125) ที่ราว 28 lbs:
 *   ตั้ง = นอน → ล่าง +1, กลาง −1, บน −1.8 · นอน +10% → ล่าง ~0, กลาง −1.5, บน −1.8
 * ความยาวต้นทางบอกแค่ว่า "ใกล้เดิม" — ความชันของ length เป็นค่าสมมติ
 */
export const frameDeform = (mainLbs: number, crossLbs: number): FrameDeform => {
    const scale = mainLbs / REFERENCE_LBS;
    const extra = crossLbs / mainLbs - 1;
    return {
        length: scale * 5 * extra,
        bottom: scale * (1 - 10 * extra),
        middle: scale * (-1 - 5 * extra),
        top: scale * -1.8,
    };
};

/** ความกว้างที่เปลี่ยนไป ณ ระดับ v (−1 = โคนหัว, 1 = ยอดหัว) — โค้งผ่านค่าล่าง/กลาง/บนที่ v = −0.6, 0, 0.6 */
export const widthDeltaAt = (d: FrameDeform, v: number) => {
    const u = Math.max(-1, Math.min(1, v / 0.6));
    return d.middle + ((d.top - d.bottom) / 2) * u + ((d.top + d.bottom) / 2 - d.middle) * u * u;
};

export const deformPoint = (p: Point, spec: RacketSpec, d: FrameDeform): Point => ({
    x: p.x * (1 + widthDeltaAt(d, p.y / (spec.headLength / 2)) / spec.headWidth),
    y: p.y * (1 + d.length / spec.headLength),
});

/**
 * การเปลี่ยนรูปเทียบกับ "ทรงที่วัดมา" ซึ่งโดนดึงอยู่แล้วที่ `strungLbs`
 * exaggeration คูณระยะที่ขยับจากทรงก่อนขึง (0 = ทรงก่อนขึง, 1 = ขนาดจริง)
 */
export const shapeDeform = (
    spec: RacketSpec,
    mainLbs: number,
    crossLbs: number,
    exaggeration: number
): FrameDeform => {
    const now = frameDeform(mainLbs, crossLbs);
    const measured = frameDeform(spec.strungLbs, spec.strungLbs);
    const at = (k: keyof FrameDeform) => now[k] * exaggeration - measured[k];
    return { length: at("length"), bottom: at("bottom"), middle: at("middle"), top: at("top") };
};

/** ค่า headShape ที่สัดส่วน f (0 = ยอดหัว, 1 = โคนหัว) — Catmull-Rom ให้เส้นไม่หัก */
const shapeAt = (shape: number[], f: number) => {
    const last = shape.length - 1;
    const i = Math.min(last - 1, Math.floor(f * last));
    const t = f * last - i;
    const p = (k: number) => shape[Math.max(0, Math.min(last, k))];
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
};

/** จุดบนเส้นกลางกรอบตามทรงที่วัดมา เรียงทวนเข็ม เริ่มจากด้านขวา */
export const headOutline = (spec: RacketSpec, segments = 180): Point[] => {
    const a = (spec.headWidth - spec.frameWidth) / 2;
    const b = (spec.headLength - spec.frameWidth) / 2;
    return Array.from({ length: segments }, (_, i) => {
        const t = (i / segments) * Math.PI * 2;
        const y = Math.sin(t);
        return { x: a * Math.cos(t) * shapeAt(spec.headShape, Math.acos(y) / Math.PI), y: b * y };
    });
};

export interface StringLine {
    from: Point;
    to: Point;
    kind: "main" | "cross";
}

/** จุดที่เส้นตรง axis = value ตัดกับกรอบ คืนค่าต่ำสุด/สูงสุดของอีกแกน */
const crossings = (outline: Point[], axis: "x" | "y", value: number): [number, number] => {
    const other = axis === "x" ? "y" : "x";
    const hits = outline.flatMap((p, i) => {
        const q = outline[(i + 1) % outline.length];
        if (p[axis] < value === q[axis] < value) return [];
        return [p[other] + ((value - p[axis]) / (q[axis] - p[axis])) * (q[other] - p[other])];
    });
    return [Math.min(...hits), Math.max(...hits)];
};

/** แนวเอ็นทุกเส้น ปลายเกาะเส้นกลางกรอบ */
export const stringLines = (spec: RacketSpec): StringLine[] => {
    const outline = headOutline(spec, 720);
    const mains = Array.from({ length: spec.mains }, (_, i): StringLine => {
        const x = (i / (spec.mains - 1) - 0.5) * spec.mainSpan;
        const [low, high] = crossings(outline, "x", x);
        return { kind: "main", from: { x, y: low }, to: { x, y: high } };
    });
    const crosses = Array.from({ length: spec.crosses }, (_, i): StringLine => {
        const y = spec.crossBottom + (i / (spec.crosses - 1)) * (spec.crossTop - spec.crossBottom);
        const [low, high] = crossings(outline, "y", y);
        return { kind: "cross", from: { x: low, y }, to: { x: high, y } };
    });
    return [...mains, ...crosses];
};

/**
 * Sweet spot เพื่อการแสดงผล: ค่อนไปทางยอดหัวเล็กน้อย และหดเมื่อเอ็นตึงขึ้น
 * ทิศมาจากงานวิจัยลูกตบ (McErlain-Naylor 2020) · ระยะ 19 mm ยังไม่ได้ยืนยันกับตัวเต็ม · ขนาดเป็นค่าสมมติ
 */
export const sweetSpot = (spec: RacketSpec, mainLbs: number, crossLbs: number) => {
    const avg = (mainLbs + crossLbs) / 2;
    const size = Math.max(0.2, 0.42 - (avg - 20) * 0.011);
    return { y: 19, radiusX: (spec.headWidth / 2) * size, radiusY: (spec.headLength / 2) * size };
};
