import { headOutline } from "./khueng";

import type { Point } from "./khueng";
import type { RacketSpec } from "../configs/khuengRackets";

/**
 * ลูกกระทบเอ็น — คิดเป็นสปริงมีแรงหน่วงหนึ่งตัว มองจากไม้ (ไม้อยู่นิ่ง ลูกวิ่งเข้าหา)
 *
 * ยึดค่าวัดสองตัว: เวลาสัมผัสราว 1.4 ms (กล้อง 15,000 fps อ้างใน Sci Rep 2023, s41598-023-37108-x)
 * และลูกเด้งกลับราวครึ่งหนึ่งของความเร็วเข้า (0.45–0.53, JNSMR 2016)
 * ค่าสมมติ: 1.4 ms ตรงกับกลางหน้าไม้ที่ 26 lbs · ความแข็งแปรตามความตึง · การสั่นหลังลูกออก
 * ไม่ได้คิดหัวคอร์กยุบ ก้านงอ หรือกรอบบิด ของจริงเอ็นจึงน่าจะยุบน้อยกว่านี้
 */
const SHUTTLE_KG = 0.0052;
const REBOUND = 0.5;
const REFERENCE = { contactMs: 1.4, lbs: 26 };
/** รัศมีที่เอ็นโอบหัวคอร์ก (mm) */
const CONTACT_RADIUS = 9;

const DAMPING = -Math.log(REBOUND) / Math.PI; // ζ/√(1−ζ²)

export interface Impact {
    /** ระยะที่เอ็นยุบลึกสุด (mm) */
    depth: number;
    contactMs: number;
    /** แรงหน้าเอ็น (N/mm) */
    stiffness: number;
    /** เวลานับจากลูกแตะเอ็น (ms) → เอ็นยุบ / ลูกอยู่ลึก (mm, ลบ = อยู่หน้าเอ็น) */
    at: (ms: number) => { strings: number; shuttle: number };
}

/** ระยะจากจุดหนึ่งบนหน้าไม้ไปถึงขอบในของกรอบ ตามทิศ (เรเดียน) */
export const rimFrom = (spec: RacketSpec, from: Point) => {
    const STEPS = 720;
    const rim = headOutline(spec, STEPS)
        .map((p) => ({
            angle: Math.atan2(p.y - from.y, p.x - from.x),
            distance: Math.hypot(p.x - from.x, p.y - from.y) - spec.frameWidth / 2,
        }))
        .sort((a, b) => a.angle - b.angle);
    const table: number[] = [];
    let next = 0;
    for (let i = 0; i < STEPS; i++) {
        const angle = (i / STEPS) * Math.PI * 2 - Math.PI;
        while (next < rim.length && rim[next].angle < angle) next++;
        const b = rim[next % rim.length];
        const a = rim[(next + rim.length - 1) % rim.length];
        const turn = Math.PI * 2;
        const span = (b.angle - a.angle + turn) % turn || 1;
        table.push(a.distance + (((angle - a.angle + turn) % turn) / span) * (b.distance - a.distance));
    }
    return (angle: number) => {
        const f = ((angle / (Math.PI * 2) + 1.5) % 1) * STEPS;
        const i = Math.floor(f) % STEPS;
        return table[i] + (f % 1) * (table[(i + 1) % STEPS] - table[i]);
    };
};

/** ตีได้เฉพาะจุดที่หัวคอร์กไม่ชนกรอบ */
export const canHit = (spec: RacketSpec, p: Point) =>
    Math.hypot(p.x, p.y) < rimFrom(spec, { x: 0, y: 0 })(Math.atan2(p.y, p.x)) - 14;

/** สัดส่วนการยุบ (1 = จุดกระทบ, 0 = ขอบกรอบ) — ทรงผืนตึงที่โดนกดเป็นจุด */
export const dentProfile = (spec: RacketSpec, hit: Point) => {
    const rim = rimFrom(spec, hit);
    const a2 = CONTACT_RADIUS ** 2;
    return (p: Point) => {
        const [dx, dy] = [p.x - hit.x, p.y - hit.y];
        const r2 = rim(Math.atan2(dy, dx)) ** 2;
        const d2 = dx * dx + dy * dy;
        return d2 >= r2 ? 0 : Math.log((r2 + a2) / (d2 + a2)) / Math.log((r2 + a2) / a2);
    };
};

/** ความแข็งเทียบกับกลางหน้าไม้ — ยิ่งใกล้กรอบ เอ็นช่วงสั้นยิ่งแข็ง */
const positionFactor = (spec: RacketSpec, hit: Point) => {
    const hardness = (p: Point) => {
        const rim = rimFrom(spec, p);
        return [0, 0.5, 1, 1.5].reduce((sum, quarter) => sum + 1 / rim(quarter * Math.PI), 0);
    };
    return hardness(hit) / hardness({ x: 0, y: 0 });
};

export const impact = (
    spec: RacketSpec,
    { mainLbs, crossLbs, speed, hit }: { mainLbs: number; crossLbs: number; speed: number; hit: Point }
): Impact => {
    // speed เป็น m/s ซึ่งเท่ากับ mm/ms พอดี
    const hardness = ((mainLbs + crossLbs) / 2 / REFERENCE.lbs) * positionFactor(spec, hit);
    const swing = (Math.PI / REFERENCE.contactMs) * Math.sqrt(hardness); // rad/ms
    const contactMs = Math.PI / swing;
    const press = (ms: number) => (speed / swing) * Math.exp(-DAMPING * swing * ms) * Math.sin(swing * ms);
    const out = speed * REBOUND;
    // เอ็นเปล่าสั่นเร็วกว่าตอนมีลูกติดอยู่ (ประมาณจากน้ำหนักเอ็น) แล้วค่อย ๆ หยุด
    const ring = 8.2 * Math.sqrt(hardness);

    return {
        depth: press(Math.atan(1 / DAMPING) / swing),
        contactMs,
        stiffness: (SHUTTLE_KG * (swing * 1000) ** 2 * (1 + DAMPING ** 2)) / 1000,
        at: (ms) => {
            if (ms <= 0) return { strings: 0, shuttle: speed * ms };
            if (ms <= contactMs) return { strings: press(ms), shuttle: press(ms) };
            const after = ms - contactMs;
            return {
                strings: (-out / ring) * Math.exp(-after / 1.4) * Math.sin(ring * after),
                shuttle: -out * after,
            };
        },
    };
};
