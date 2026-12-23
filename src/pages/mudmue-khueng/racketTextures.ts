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

/** ตัวหนังสือกึ่งกลางที่จุดกำเนิด ยืดให้กว้าง/สูงตามที่กำหนด */
const drawText = (ctx: CanvasRenderingContext2D, text: string, color: string, width: number, height: number) => {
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

export const frameTexture = (spec: RacketSpec, holes: Point[], renderer: THREE.WebGLRenderer, onReady: () => void) => {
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
                ctx.drawImage(image, 0, 0, image.width, 1, 0, 0, W, wall + 1);
                ctx.drawImage(image, 0, wall, W, face);
            }
            art.frameText.forEach((t) => {
                ctx.save();
                ctx.translate(((t.from + t.to) / 720) * W, wall + face * 0.34);
                if (back) ctx.scale(-1, 1); // ให้อ่านออกเมื่อมองจากด้านหลัง
                drawText(ctx, t.text, t.color, ((t.to - t.from) / 360) * W, face * 0.32);
                ctx.restore();
            });
            ctx.restore();
        }

        /* ร่องกับรูตาไก่ที่ผนังนอก — อยู่บนรอยต่อของ texture จึงวาดทั้งสองขอบ */
        const pxPerMm = W / (Math.PI * ((spec.headLength + spec.headWidth) / 2));
        const wallPxPerMm = (wall * 2) / (spec.frameDepth * 0.8);
        for (const y of [0, H]) {
            ctx.fillStyle = "rgba(0,0,0,0.22)";
            ctx.fillRect(0, y - 1.5 * wallPxPerMm, W, 3 * wallPxPerMm);
            holes.forEach((p) => {
                const at = hoopPosition(spec, p) * W;
                for (const [r, color] of [[1.9, "#26252a"], [1.25, "#050506"]] as const) {
                    ctx.fillStyle = color;
                    ctx.beginPath();
                    ctx.ellipse(at, y, r * pxPerMm, r * wallPxPerMm, 0, 0, Math.PI * 2);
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

/** แกนนอน = รอบก้าน เริ่มจากด้านหน้าไปทางขวา · แกนตั้ง = จากโคนหัวลงหาด้าม */
export const shaftTexture = (spec: RacketSpec, renderer: THREE.WebGLRenderer) => {
    const W = 512;
    const H = 4096;
    const { canvas, ctx } = canvasOf(W, H);
    const x = (deg: number) => (deg / 360) * W;
    const y = (mm: number) => (mm / spec.shaftLength) * H;
    ctx.fillStyle = spec.art.shaftBase;
    ctx.fillRect(0, 0, W, H);
    // ไล่ตามลำดับลาย แล้ววาดซ้ำเหลื่อมรอบ ลายที่คร่อมรอยต่อจะได้ไม่ขาด
    spec.art.shaft.forEach((d) => {
        for (const turn of [0, 360]) {
            ctx.fillStyle = d.color;
            ctx.beginPath();
            d.points.forEach(([a, mm]) => ctx.lineTo(x(a + turn), y(mm)));
            ctx.fill();
        }
    });
    const across = W / (Math.PI * spec.shaftDiameter); // px ต่อ mm รอบก้าน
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
