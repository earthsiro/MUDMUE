import * as THREE from "three";

import type { Decal } from "../../configs/khuengArtwork";
import type { Point } from "../../helpers/khueng";
import type { RacketSpec } from "../../configs/khuengRackets";

const canvasOf = (width: number, height: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return { canvas, ctx: canvas.getContext("2d")! };
};

const toTexture = (canvas: HTMLCanvasElement, anisotropy: number) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    return texture;
};

const fill = (ctx: CanvasRenderingContext2D, decal: Decal, map: (p: [number, number]) => [number, number]) => {
    ctx.fillStyle = decal.color;
    ctx.beginPath();
    decal.points.forEach((p) => ctx.lineTo(...map(p)));
    ctx.fill();
};

/** องศาตามเข็มจากยอดหัว */
export const clockAngle = (p: Point) => ((Math.atan2(p.x, p.y) * 180) / Math.PI + 360) % 360;

/** แกนนอน = รอบหัวไม้ · ครึ่งบน = ด้านหน้า (นอก→ใน) · ครึ่งล่าง = ด้านหลัง (ใน→นอก) */
export const frameTexture = (spec: RacketSpec, holes: Point[], renderer: THREE.WebGLRenderer) => {
    const W = Math.min(8192, renderer.capabilities.maxTextureSize);
    const face = 128;
    const { canvas, ctx } = canvasOf(W, face * 2);
    const { art } = spec;
    const x = (deg: number) => (deg / 360) * W;
    ctx.fillStyle = art.frameBase;
    ctx.fillRect(0, 0, W, face * 2);

    for (const back of [false, true]) {
        ctx.save();
        if (back) ctx.transform(1, 0, 0, -1, 0, face * 2);
        art.frame.forEach((d) => fill(ctx, d, ([a, v]) => [x(a), v * face]));
        art.frameText.forEach((t) => {
            ctx.save();
            ctx.translate(x((t.from + t.to) / 2), face * 0.42);
            if (back) ctx.scale(-1, 1); // ให้อ่านออกเมื่อมองจากด้านหลัง
            ctx.fillStyle = t.color;
            ctx.font = "italic 700 56px 'Noto Sans', sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.scale(x(t.to - t.from) / ctx.measureText(t.text).width, 1);
            ctx.fillText(t.text, 0, 0);
            ctx.restore();
        });
        ctx.restore();
    }

    /* ร่องกับรูตาไก่ที่ขอบนอก — อยู่บนรอยต่อของ texture จึงวาดทั้งสองขอบ */
    const pxPerMm = W / (Math.PI * ((spec.headLength + spec.headWidth) / 2));
    for (const y of [0, face * 2]) {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(0, y - 9, W, 18);
        ctx.fillStyle = "#0b0b0d";
        holes.forEach((p) => {
            ctx.beginPath();
            ctx.ellipse(x(clockAngle(p)), y, 1.6 * pxPerMm, 15, 0, 0, Math.PI * 2);
            ctx.fill();
        });
    }
    return toTexture(canvas, renderer.capabilities.getMaxAnisotropy());
};

/** แกนนอน = รอบก้าน เริ่มจากด้านหน้าไปทางขวา · แกนตั้ง = จากโคนหัวลงหาด้าม */
export const shaftTexture = (spec: RacketSpec, renderer: THREE.WebGLRenderer) => {
    const { canvas, ctx } = canvasOf(256, 2048);
    ctx.fillStyle = spec.art.shaftBase;
    ctx.fillRect(0, 0, 256, 2048);
    const y = (mm: number) => (mm / spec.shaftLength) * 2048;
    // วาดซ้ำเหลื่อมหนึ่งรอบ ลายที่คร่อมด้านหน้าจะได้ไม่ขาด
    for (const turn of [0, 360]) {
        spec.art.shaft.forEach((d) => fill(ctx, d, ([a, mm]) => [((a + turn) / 360) * 256, y(mm)]));
    }
    return toTexture(canvas, renderer.capabilities.getMaxAnisotropy());
};

export const coneTexture = (spec: RacketSpec, renderer: THREE.WebGLRenderer) => {
    const { canvas, ctx } = canvasOf(1024, 512);
    ctx.fillStyle = spec.art.cone;
    ctx.fillRect(0, 0, 1024, 512);
    if (spec.art.coneDot) {
        const at = [256, 290] as const; // ด้านขวาของไม้
        ctx.fillStyle = spec.art.coneDot;
        ctx.beginPath();
        ctx.ellipse(...at, 72, 52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = spec.art.coneDot;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(...at, 90, 66, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
    return toTexture(canvas, renderer.capabilities.getMaxAnisotropy());
};
