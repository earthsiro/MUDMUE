import * as THREE from "three";

import { FRAME_WALL, hoopPosition } from "./racketTextures";
import { headOutline, stringLines } from "../../helpers/khueng";

import type { RacketSpec } from "../../configs/khuengRackets";
import type { Point, StringLine } from "../../helpers/khueng";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const RING = 72;
const STRING_RADIUS = 0.34;
/** ร่องเอ็นรอบผนังนอก ที่ตาไก่นั่งอยู่ */
export const GROOVE = 0.8;

/** กรอบหน้าตัดเหลี่ยมมน พร้อม UV สำหรับลาย — เริ่มจากยอดหัว วนทวนเข็ม */
export const frameGeometry = (spec: RacketSpec) => {
    const outline = headOutline(spec, 240);
    const top = outline.length / 4;
    const count = outline.length;
    const at = (i: number) => outline[(i + top + count) % count];
    const position: number[] = [];
    const normal: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    const power = (v: number, n: number) => Math.sign(v) * Math.abs(v) ** n;
    /** แนวตั้งของ texture ที่มุม t ของหน้าตัด (0 = กลางผนังนอก, π = กลางผนังใน) */
    const wallEnd = Math.PI * 0.2;
    const across = (t: number): number => {
        if (t > Math.PI) return 1 - across(Math.PI * 2 - t);
        if (t <= wallEnd) return (t / wallEnd) * FRAME_WALL;
        const edge = Math.cos(wallEnd) ** 0.75;
        return FRAME_WALL + ((edge - power(Math.cos(t), 0.75)) / (edge + 1)) * (0.5 - FRAME_WALL);
    };

    /** หน้าตัดกรอบ [ออกด้านนอก, ความหนา] รวมร่องเอ็น */
    const section = (t: number) => {
        const fromWall = Math.min(Math.abs(t), Math.PI * 2 - t);
        const groove = GROOVE * Math.exp(-((fromWall / 0.4) ** 6));
        return [
            (power(Math.cos(t), 0.75) * spec.frameWidth) / 2 - groove,
            (power(Math.sin(t), 0.75) * spec.frameDepth) / 2,
        ];
    };
    const ring = Array.from({ length: RING + 1 }, (_, k) => {
        const t = (k / RING) * Math.PI * 2;
        const [out, z] = section(t);
        const [a, b] = [section(t - 0.01), section(t + 0.01)];
        const n = new THREE.Vector2(b[1] - a[1], a[0] - b[0]).normalize();
        return { t, out, z, n };
    });

    for (let i = 0; i <= count; i++) {
        const p = at(i);
        const prev = at(i - 1);
        const next = at(i + 1);
        const len = Math.hypot(next.x - prev.x, next.y - prev.y);
        const nx = (next.y - prev.y) / len;
        const ny = -(next.x - prev.x) / len;
        const u = i === 0 ? 1 : i === count ? 0 : hoopPosition(spec, p);
        for (let k = 0; k <= RING; k++) {
            const { t, out, z, n } = ring[k];
            position.push(p.x + nx * out, p.y + ny * out, z);
            normal.push(nx * n.x, ny * n.x, n.y);
            uv.push(u, 1 - across(t));
            if (i < count && k < RING) {
                const a = i * (RING + 1) + k;
                const b = a + RING + 1;
                index.push(a, b, b + 1, a, b + 1, a + 1);
            }
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    return geometry;
};

/** ทิศชี้ออกนอกกรอบ ณ จุดบนเส้นกลางกรอบ */
const outwardOf = (spec: RacketSpec) => {
    const outline = headOutline(spec, 720);
    return (p: Point): Point => {
        let near = 0;
        outline.forEach((q, i) => {
            const o = outline[near];
            if (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(o.x - p.x, o.y - p.y)) near = i;
        });
        const a = outline[(near + 719) % 720];
        const b = outline[(near + 1) % 720];
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        return { x: (b.y - a.y) / length, y: (a.x - b.x) / length };
    };
};

/** เอ็นทุกเส้นสานขึ้น-ลงสลับกันที่จุดตัด */
export const stringsGeometry = (spec: RacketSpec) => {
    const lines = stringLines(spec);
    const mains = lines.filter((l) => l.kind === "main");
    const crosses = lines.filter((l) => l.kind === "cross");
    const weave = (line: StringLine, others: StringLine[], own: number, phase: number) => {
        const main = line.kind === "main";
        const from = main ? line.from.y : line.from.x;
        const to = main ? line.to.y : line.to.x;
        const fixed = main ? line.from.x : line.from.y;
        const vec = (s: number, z: number) => (main ? new THREE.Vector3(fixed, s, z) : new THREE.Vector3(s, fixed, z));
        const knots = others
            .map((o, j) => ({ s: main ? o.from.y : o.from.x, z: ((own + j) % 2 ? 1 : -1) * phase * STRING_RADIUS }))
            .filter((k) => k.s > from + 4 && k.s < to - 4);
        const curve = new THREE.CatmullRomCurve3([vec(from, 0), ...knots.map((k) => vec(k.s, k.z)), vec(to, 0)]);
        return new THREE.TubeGeometry(curve, knots.length * 3, STRING_RADIUS, 6);
    };
    /* เอ็นที่อ้อมด้านนอกกรอบจากรูหนึ่งไปอีกรู — ร้อยสลับข้าง จึงเห็นเป็นคู่ ๆ */
    const outward = outwardOf(spec);
    const bridge = (p: Point, q: Point) => {
        const on = (s: Point, out: number) => {
            const n = outward(s);
            return new THREE.Vector3(s.x + n.x * out, s.y + n.y * out, 0);
        };
        const floor = spec.frameWidth / 2 - GROOVE;
        const [a, b] = [on(p, floor + 1.35), on(q, floor + 1.35)];
        const middle = on({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, floor + 0.9);
        const path = new THREE.CatmullRomCurve3([on(p, floor - 1), a.clone().lerp(b, 0.12), middle, b.clone().lerp(a, 0.12), on(q, floor - 1)]);
        return new THREE.TubeGeometry(path, 20, STRING_RADIUS, 6);
    };
    const bridges = [mains, crosses].flatMap((lines) =>
        lines.slice(1).map((l, i) => {
            const end = i % 2 ? "to" : "from";
            return bridge(lines[i][end], l[end]);
        })
    );
    return mergeGeometries([
        ...mains.map((l, i) => weave(l, crosses, i, 1)),
        ...crosses.map((l, i) => weave(l, mains, i, -1)),
        ...bridges,
    ]);
};

/** ตาไก่ด้านนอกกรอบ: วงแหวนนูนขึ้นจากร่อง มีรูตรงกลาง */
export const eyeletsGeometry = (spec: RacketSpec) => {
    const outward = outwardOf(spec);
    const floor = spec.frameWidth / 2 - GROOVE;
    const up = new THREE.Vector3(0, 1, 0);
    const profile = [[0, -0.6], [1, -0.4], [1.1, 0.75], [1.3, 1], [1.65, 1], [1.95, 0.75], [2.1, 0.3], [2.1, -0.5]];
    return mergeGeometries(
        stringLines(spec).flatMap((l) =>
            [l.from, l.to].map((p) => {
                const n = outward(p);
                return new THREE.LatheGeometry(
                    profile.map(([r, h]) => new THREE.Vector2(r, h)).reverse(),
                    20
                )
                    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(n.x, n.y, 0)))
                    .translate(p.x + n.x * floor, p.y + n.y * floor, 0);
            })
        )
    );
};

/** ปลอกตาไก่ที่โผล่พ้นขอบในของกรอบ */
export const grommetsGeometry = (spec: RacketSpec) => {
    const up = new THREE.Vector3(0, 1, 0);
    const sleeve = (end: THREE.Vector3, inward: THREE.Vector3) =>
        new THREE.CylinderGeometry(0.95, 1.3, 7, 10)
            .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, inward))
            .translate(end.x + inward.x * 3.5, end.y + inward.y * 3.5, 0);
    return mergeGeometries(
        stringLines(spec).flatMap((l) => {
            const a = new THREE.Vector3(l.from.x, l.from.y, 0);
            const b = new THREE.Vector3(l.to.x, l.to.y, 0);
            const dir = b.clone().sub(a).normalize();
            return [sleeve(a, dir), sleeve(b, dir.clone().negate())];
        })
    );
};

/** แผ่นรองตาไก่ที่นูนออกมาใต้กรอบ สองข้างของคอไม้ */
export const bumpersGeometry = (spec: RacketSpec) => {
    const outline = headOutline(spec, 720);
    const y0 = outline.length * 0.75; // โคนหัว
    return mergeGeometries(
        [-19, -11, 11, 19].map((deg) => {
            const i = Math.round(y0 + deg * 2);
            const p = outline[i];
            const q = outline[i + 1];
            const angle = Math.atan2(q.y - p.y, q.x - p.x);
            const drop = spec.frameWidth / 2 - 0.4;
            return new THREE.SphereGeometry(1, 20, 12)
                .scale(7, 1.9, 2.4)
                .rotateZ(angle)
                .translate(p.x + Math.sin(angle) * drop, p.y - Math.cos(angle) * drop, 0);
        })
    );
};

/** หมุนเส้นโปรไฟล์ [รัศมี, y] รอบแกนไม้ — เรียงจากล่างขึ้นบน */
const lathe = (profile: [number, number][]) =>
    new THREE.LatheGeometry(
        profile.map(([r, y]) => new THREE.Vector2(r, y)),
        40
    );

export const handleGeometries = (spec: RacketSpec) => {
    const r = spec.shaftDiameter / 2;
    const joint = -spec.headLength / 2;
    const coneTop = joint - spec.shaftLength;
    const gripTop = coneTop - spec.coneLength;
    const end = gripTop - spec.gripLength;

    const grip: [number, number][] = [[0, end], [14.5, end], [15.6, end + 2], [15.4, end + 8], [13.4, end + 16]];
    // กริปพันทับกันเป็นชั้น ๆ
    for (let y = end + 16; y < gripTop - 14; y += 13) grip.push([13.3, y + 0.6], [12.7, y + 12], [13.3, y + 12.8]);
    grip.push([12.6, gripTop - 8], [12.2, gripTop - 7.9]);

    return {
        shaft: new THREE.CylinderGeometry(r, r, spec.shaftLength, 32, 1, true).translate(0, joint - spec.shaftLength / 2, 0),
        cone: lathe([[10.6, gripTop], [9.8, gripTop + 6], [6.2, coneTop - 7], [5, coneTop - 1], [4.4, coneTop], [r, coneTop]]),
        tape: lathe([[12.3, gripTop - 9], [11.6, gripTop + 3], [10.4, gripTop + 3]]),
        grip: lathe(grip),
    };
};
