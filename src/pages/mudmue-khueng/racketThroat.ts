import * as THREE from "three";

import type { RacketSpec } from "../../configs/khuengRackets";
import { GROOVE } from "./racketGeometry";
import { headOutline } from "../../helpers/khueng";
import { triTable } from "three/examples/jsm/objects/MarchingCubes.js";

/** ความยาวคอไม้ที่เรียวลงไปหาก้าน (mm จากโคนหัว) — จบก่อนลายก้านเริ่ม */
const LENGTH = 34;
/** ระยะที่ผิวกรอบกับก้านโค้งหลอมเข้าหากัน */
const FILLET = 9;
const STEP = 1;

const CORNERS = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]];
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

/** min ที่มุมต่อโค้งมนแทนการหัก */
const smoothMin = (a: number, b: number, k: number) => Math.min(a, b) - (Math.max(k - Math.abs(a - b), 0) ** 2 / k) * 0.25;

/**
 * คอไม้ (T-joint) เนื้อเดียวกับกรอบ: หลอมเงาของกรอบกับก้านด้วย smoothMin แล้วถอดเป็นผิวด้วย marching cubes
 * ส่วนที่ห่างจากคอจะทับกรอบเดิมพอดี จึงไม่มีรอยต่อ
 */
export const throatGeometry = (spec: RacketSpec) => {
    const joint = -spec.headLength / 2;
    const outline = headOutline(spec, 720).filter((p) => p.y < 0 && Math.abs(p.x) < 45);

    /** ระยะจากเส้นกลางกรอบ (เส้นนี้แทบเป็นแนวนอนตลอดช่วงคอ) */
    const cache = new Map<string, number>();
    const fromCentre = (x: number, y: number) => {
        const key = `${x},${y}`;
        const known = cache.get(key);
        if (known !== undefined) return known;
        let best = Infinity;
        for (let i = 0; i < outline.length - 1; i++) {
            const p = outline[i];
            const dx = outline[i + 1].x - p.x;
            const dy = outline[i + 1].y - p.y;
            const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy)));
            best = Math.min(best, Math.hypot(x - p.x - dx * t, y - p.y - dy * t));
        }
        cache.set(key, best);
        return best;
    };

    const { lerp, smoothstep } = THREE.MathUtils;
    const field = (x: number, y: number, z: number) => {
        const centre = fromCentre(x, y);
        const down = Math.max(0, Math.min(1, (joint - y) / LENGTH));
        const radius = spec.shaftDiameter / 2 + 0.04 + 1.2 * (1 - down) ** 1.6;
        // เงาด้านหน้า: กรอบกับก้านโค้งหลอมกัน · ก้านจางหายเมื่อเข้าไปในเนื้อกรอบ ขอบในจึงไม่ปูด
        const shaft = Math.abs(x) - radius + Math.max(0, y - joint) ** 2 * 0.4;
        const edge = smoothMin(centre - spec.frameWidth / 2, shaft, FILLET);
        // หน้าตัด: เหลี่ยมมนแบบ frameGeometry ค่อย ๆ กลายเป็นวงกลมของก้าน
        const flat = smoothstep(y, joint - 24, joint);
        const half = lerp(radius, spec.frameWidth / 2, flat);
        const depth = lerp(radius, spec.frameDepth / 2, flat);
        const power = lerp(2, 2 / 0.75, flat);
        const across = Math.max(0, 1 + edge / half) ** power + (Math.abs(z) / depth) ** power;
        // ร่องเอ็นค่อย ๆ ตื้นจนหายไปตรงคอ
        const outside = y < joint + spec.frameWidth / 2 + (x * x) / 200 ? Math.min(1, centre / 3) : 0;
        const groove = GROOVE * outside * smoothstep(Math.abs(x), 11, 21) * Math.exp(-((Math.abs(z) / 2.45) ** 6));
        return (across ** (1 / power) - 1) * half + groove;
    };

    const from = [-26, joint - LENGTH, -7];
    const size = [52, LENGTH + 14, 14].map((s) => Math.round(s / STEP));
    const at = (i: number, j: number, k: number) => [from[0] + i * STEP, from[1] + j * STEP, from[2] + k * STEP] as const;
    const row = size[0] + 1;
    const slab = row * (size[1] + 1);
    const values = new Float32Array(slab * (size[2] + 1));
    for (let k = 0; k <= size[2]; k++)
        for (let j = 0; j <= size[1]; j++)
            for (let i = 0; i <= size[0]; i++) values[i + j * row + k * slab] = field(...at(i, j, k));

    const position: number[] = [];
    const normal: number[] = [];
    const gradient = (v: THREE.Vector3) => {
        const e = 0.05;
        return new THREE.Vector3(
            field(v.x + e, v.y, v.z) - field(v.x - e, v.y, v.z),
            field(v.x, v.y + e, v.z) - field(v.x, v.y - e, v.z),
            field(v.x, v.y, v.z + e) - field(v.x, v.y, v.z - e)
        ).divideScalar(2 * e);
    };
    for (let k = 0; k < size[2]; k++)
        for (let j = 0; j < size[1]; j++)
            for (let i = 0; i < size[0]; i++) {
                const v = CORNERS.map(([a, b, c]) => values[i + a + (j + b) * row + (k + c) * slab]);
                const shape = v.reduce((bits, value, n) => (value < 0 ? bits | (1 << n) : bits), 0);
                for (let t = shape * 16; triTable[t] !== -1; t += 3) {
                    const corners = [0, 1, 2].map((n) => {
                        const [a, b] = EDGES[triTable[t + n]];
                        const [p, q] = [a, b].map((c) => new THREE.Vector3(...at(i + CORNERS[c][0], j + CORNERS[c][1], k + CORNERS[c][2])));
                        const point = p.lerp(q, v[a] / (v[a] - v[b]));
                        return { point, normal: gradient(point).normalize() };
                    });
                    const [a, b, c] = corners.map((o) => o.point);
                    const facing = b.clone().sub(a).cross(c.clone().sub(a)).dot(corners[0].normal);
                    (facing < 0 ? [corners[0], corners[2], corners[1]] : corners).forEach((o) => {
                        position.push(...o.point);
                        normal.push(...o.normal);
                    });
                }
            }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    // จุดเดียวบน texture เกล็ดสี: ผิวดำล้วนจึงไม่ต้องคลี่ลาย
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
    return geometry;
};
