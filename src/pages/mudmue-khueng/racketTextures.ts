import * as THREE from "three";

import type { Point } from "../../helpers/khueng";
import type { RacketSpec } from "../../configs/khuengRackets";

const FONT = "'Noto Sans', 'Noto Sans Thai', sans-serif";

const canvasOf = (width: number, height: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return { canvas, ctx: canvas.getContext("2d")! };
};

const toTexture = (canvas: HTMLCanvasElement, renderer: THREE.WebGLRenderer) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return texture;
};

/** ตัวอักษรเหลี่ยมแบบชื่อรุ่นบนไม้จริง — แต่ละเส้นเป็นจุด x,y ในกรอบ 0–1 */
const LOGOTYPE: Record<string, [number, number][][]> = {
    H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.52], [1, 0.52]]],
    A: [[[0, 1], [0, 0.3], [0.25, 0], [1, 0], [1, 1]], [[0, 0.6], [1, 0.6]]],
    L: [[[0, 0], [0, 1], [1, 1]]],
    B: [[[0, 0], [0.85, 0], [1, 0.2], [1, 1], [0, 1], [0, 0.52], [1, 0.52]]],
    E: [[[0, 0], [1, 0]], [[1, 0.52], [0, 0.52], [0, 1], [1, 1]]],
    R: [[[0, 0], [0.85, 0], [1, 0.2], [1, 0.5], [0.85, 0.62], [0, 0.62], [0, 1]], [[0.6, 0.62], [1, 1]]],
    T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]],
    "8": [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], [[0, 0.5], [1, 0.5]]],
    "9": [[[1, 0.5], [0, 0.5], [0, 0], [1, 0], [1, 1], [0, 1]]],
    C: [[[1, 0], [0.15, 0], [0, 0.2], [0, 1], [1, 1]]],
    "7": [[[0, 0], [1, 0], [0.35, 1]]],
    "0": [[[0.15, 0], [1, 0], [1, 0.85], [0.85, 1], [0, 1], [0, 0.15], [0.15, 0]]],
    " ": [],
};

const drawLogotype = (ctx: CanvasRenderingContext2D, text: string, color: string, width: number, height: number) => {
    const pitch = width / (text.length + 0.1);
    const w = pitch * 0.68;
    const stroke = height * 0.2;
    const h = height - stroke;
    ctx.strokeStyle = color;
    ctx.lineWidth = stroke;
    ctx.lineJoin = "miter";
    [...text].forEach((letter, i) => {
        const left = -width / 2 + pitch * (i + 0.2);
        LOGOTYPE[letter].forEach((line) => {
            ctx.beginPath();
            line.forEach(([x, y]) => ctx.lineTo(left + x * w + (0.5 - y) * h * 0.4, (y - 0.5) * h));
            ctx.stroke();
        });
    });
};

/** ตัวหนังสือกึ่งกลางที่จุดกำเนิด ยืดให้กว้าง/สูงตามที่กำหนด */
const drawText = (ctx: CanvasRenderingContext2D, text: string, color: string, width: number, height: number) => {
    if ([...text].every((letter) => letter in LOGOTYPE)) return drawLogotype(ctx, text, color, width, height);
    ctx.fillStyle = color;
    ctx.font = `italic 800 100px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.scale(width / ctx.measureText(text).width, height / 72); // ตัวพิมพ์ใหญ่สูงราว 0.72 ของขนาดฟอนต์
    ctx.fillText(text, 0, 36);
};

/** สัดส่วนรอบหัวไม้ 0–1 ตามเข็มจากยอดหัว — นิยามเดียวกับ headShape และภาพลายกรอบ */
export const hoopPosition = (spec: RacketSpec, p: Point) => {
    const b = (spec.headLength - spec.frameWidth) / 2;
    const t = Math.acos(Math.max(-1, Math.min(1, p.y / b))) / (Math.PI * 2);
    return p.x >= 0 ? t : 1 - t;
};

/** แนวตั้งของ texture กรอบ: ผนังนอกครึ่งหน้า, หน้าไม้, หลังไม้, ผนังนอกครึ่งหลัง */
export const FRAME_WALL = 0.14;

export const frameTexture = (spec: RacketSpec, renderer: THREE.WebGLRenderer, onReady: () => void) => {
    const W = Math.min(8192, renderer.capabilities.maxTextureSize);
    const H = 512;
    const wall = FRAME_WALL * H;
    const face = H / 2 - wall;
    const { canvas, ctx } = canvasOf(W, H);
    const { art } = spec;
    const texture = toTexture(canvas, renderer);
    let disposed = false;
    texture.addEventListener("dispose", () => (disposed = true));

    const paint = (image?: HTMLImageElement) => {
        ctx.fillStyle = art.frameBase;
        ctx.fillRect(0, 0, W, H);
        for (const back of [false, true]) {
            ctx.save();
            if (back) ctx.transform(1, 0, 0, -1, 0, H);
            if (image) {
                ctx.drawImage(image, 0, wall, W, face);
            }
            art.frameText.filter((t) => !!t.back === back).forEach((t) => {
                for (const turn of t.from < 0 ? [0, W] : [0]) {
                    ctx.save();
                    ctx.translate(((t.from + t.to) / 720) * W + turn, wall + face * t.at);
                    if (back) ctx.scale(-1, 1); // ให้อ่านออกเมื่อมองจากด้านหลัง
                    if (t.flip) ctx.scale(-1, -1);
                    drawText(ctx, t.text, t.color, ((t.to - t.from) / 360) * W, face * t.size);
                    ctx.restore();
                }
            });
            ctx.restore();
        }

        /* ผนังนอกเป็นสีพื้นล้วน ปลายมนตรงที่ชนส่วนสีดำ */
        for (const y of [0, H]) {
            art.frameWall.forEach((w) => {
                const width = ((w.to - w.from) / 360) * W;
                for (const turn of w.from < 0 ? [0, W] : [0]) {
                    const x = (w.from / 360) * W + turn;
                    ctx.fillStyle = w.color;
                    if (w.fade) {
                        const soft = w.fade / (w.to - w.from);
                        const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
                        [`${w.color}00`, w.color, w.color, `${w.color}00`].forEach((c, i) =>
                            gradient.addColorStop([0, soft, 1 - soft, 1][i], c)
                        );
                        ctx.fillStyle = gradient;
                    }
                    ctx.beginPath();
                    ctx.roundRect(x, y - wall, width, wall * 2, w.fade ? 0 : wall);
                    ctx.fill();
                }
            });
        }
        texture.needsUpdate = true;
    };

    paint();
    const image = new Image();
    image.onload = () => {
        if (disposed) return;
        paint(image);
        onReady();
    };
    image.src = art.frame;
    return texture;
};

/** เกล็ดเมทัลลิกละเอียดในเนื้อสี: G = ความด้าน, B = ความเป็นโลหะ */
export const flakeTexture = () => {
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < data.length; i += 4) {
        const flake = Math.random() ** 3;
        data.set([255, 255 - flake * 110, 150 + flake * 105, 255], i);
    }
    const texture = new THREE.DataTexture(data, size, size);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
};

/** แกนนอน = รอบก้าน เริ่มจากด้านหน้าไปทางขวา · แกนตั้ง = จากโคนหัวลงหาด้าม */
export const shaftTexture = (spec: RacketSpec, renderer: THREE.WebGLRenderer) => {
    const W = 512;
    const H = 4096;
    const { canvas, ctx } = canvasOf(W, H);
    const x = (deg: number) => (deg / 360) * W;
    const y = (mm: number) => (mm / spec.shaftLength) * H;
    const { shaftBase, shaftWeave } = spec.art;
    if (typeof shaftBase === "string") ctx.fillStyle = shaftBase;
    else {
        const gradient = ctx.createLinearGradient(0, 0, 0, H);
        shaftBase.forEach(([color, mm]) => gradient.addColorStop(mm / spec.shaftLength, color));
        ctx.fillStyle = gradient;
    }
    ctx.fillRect(0, 0, W, H);
    if (shaftWeave) {
        const cell = W / 24;
        ctx.fillStyle = "rgba(255,255,255,0.07)";
        for (let j = Math.ceil(y(shaftWeave[0]) / cell); j * cell < y(shaftWeave[1]); j++)
            for (let i = j % 2; i < 24; i += 2) ctx.fillRect(i * cell, j * cell, cell, cell);
    }
    const across = W / (Math.PI * spec.shaftDiameter); // px ต่อ mm รอบก้าน
    // ไล่ตามลำดับลาย แล้ววาดซ้ำเหลื่อมรอบ ลายที่คร่อมรอยต่อจะได้ไม่ขาด
    spec.art.shaft.forEach((d) => {
        for (const turn of [-360, 0, 360]) {
            ctx.beginPath();
            if (d.line) {
                ctx.strokeStyle = d.color;
                ctx.lineWidth = d.line * across;
                ctx.lineCap = ctx.lineJoin = "round";
                d.points.forEach(([a, mm], i) => {
                    const next = d.points[i + 1];
                    if (i === 0 || !next) ctx.lineTo(x(a + turn), y(mm));
                    else ctx.quadraticCurveTo(x(a + turn), y(mm), x((a + next[0]) / 2 + turn), y((mm + next[1]) / 2));
                });
                ctx.stroke();
            } else {
                ctx.fillStyle = d.color;
                d.points.forEach(([a, mm]) => ctx.lineTo(x(a + turn), y(mm)));
                ctx.fill();
            }
        }
    });
    spec.art.shaftText.forEach((t) => {
        ctx.save();
        ctx.translate(x((t.angle + 360) % 360), y((t.from + t.to) / 2));
        ctx.rotate(Math.PI / 2);
        drawText(ctx, t.text, t.color, y(t.to - t.from), t.size * across);
        ctx.restore();
    });
    return toTexture(canvas, renderer);
};

export const coneTexture = (spec: RacketSpec, renderer: THREE.WebGLRenderer) => {
    const { canvas, ctx } = canvasOf(1024, 512);
    ctx.fillStyle = spec.art.cone;
    ctx.fillRect(0, 0, 1024, 512);
    if (spec.art.conePanel) {
        ctx.fillStyle = spec.art.conePanel;
        [0, 512, 1024].forEach((x) => ctx.fillRect(x - 110, 0, 220, 512));
    }
    const dot = spec.art.coneDot;
    if (dot) {
        const at = [(((dot.angle + 360) % 360) / 360) * 1024, 300] as const;
        ctx.fillStyle = dot.color;
        ctx.strokeStyle = dot.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(...at, 62, 50, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(...at, 78, 63, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
    return toTexture(canvas, renderer);
};

/** สีกริป ไล่จากท้ายด้ามขึ้นไปหา cone */
export const gripTexture = (spec: RacketSpec, renderer: THREE.WebGLRenderer) => {
    const { canvas, ctx } = canvasOf(4, 256);
    const gradient = ctx.createLinearGradient(0, 256, 0, 0);
    gradient.addColorStop(0, spec.art.gripEnd ?? spec.art.grip);
    gradient.addColorStop(1, spec.art.grip);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 4, 256);
    return toTexture(canvas, renderer);
};
