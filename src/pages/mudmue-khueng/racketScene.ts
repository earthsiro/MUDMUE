import * as THREE from "three";

import { deformPoint, headOutline, shapeDeform, stringLines, sweetSpot } from "../../helpers/khueng";

import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { FrameDeform } from "../../helpers/khueng";
import type { RacketSpec } from "../../configs/khuengRackets";

export interface SceneState {
    mainLbs: number;
    crossLbs: number;
    /** คูณการเปลี่ยนรูปให้มองเห็น (1 = ขนาดจริง) */
    exaggeration: number;
    showSweetSpot: boolean;
}

const RING = 12;
const UP = new THREE.Vector3(0, 1, 0);

/** ท่อหน้าตัดวงรีวิ่งรอบหัวไม้ */
const buildFrame = (spec: RacketSpec, geometry: THREE.BufferGeometry, d: FrameDeform) => {
    const pts = headOutline(spec).map((p) => deformPoint(p, spec, d));
    const count = pts.length;
    const position = new Float32Array(count * RING * 3);
    pts.forEach((p, i) => {
        const prev = pts[(i + count - 1) % count];
        const next = pts[(i + 1) % count];
        const len = Math.hypot(next.x - prev.x, next.y - prev.y);
        const nx = (next.y - prev.y) / len;
        const ny = -(next.x - prev.x) / len;
        for (let k = 0; k < RING; k++) {
            const t = (k / RING) * Math.PI * 2;
            const out = (Math.cos(t) * spec.frameWidth) / 2;
            position.set([p.x + nx * out, p.y + ny * out, (Math.sin(t) * spec.frameDepth) / 2], (i * RING + k) * 3);
        }
    });
    geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
    geometry.computeVertexNormals();
};

const frameIndex = (count: number) => {
    const index: number[] = [];
    for (let i = 0; i < count; i++) {
        for (let k = 0; k < RING; k++) {
            const a = i * RING + k;
            const b = ((i + 1) % count) * RING + k;
            const c = ((i + 1) % count) * RING + ((k + 1) % RING);
            const e = i * RING + ((k + 1) % RING);
            index.push(a, b, c, a, c, e);
        }
    }
    return index;
};

const glowTexture = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,20,147,0.85)");
    g.addColorStop(0.5, "rgba(255,137,60,0.5)");
    g.addColorStop(1, "rgba(255,220,80,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
};

/** วาดเฉพาะตอนมีอะไรเปลี่ยน (หมุน/ปรับค่า/ย่อจอ) — ไม่กินแบตตอนอยู่นิ่ง */
export const createRacketScene = (host: HTMLElement, spec: RacketSpec) => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 10, 5000);
    camera.position.set(90, 0, 620);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 250;
    controls.maxDistance = 1800;

    scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b4d8, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(200, 300, 500);
    scene.add(key);

    /* กรอบ — ซ้าย/ขวาคนละสี ยอดหัวกับโคนหัวอีกสี */
    const outline = headOutline(spec);
    const frame = new THREE.BufferGeometry();
    frame.setIndex(frameIndex(outline.length));
    const { left, right, cap, capTop, capBottom } = spec.colors;
    const colors = outline.flatMap((p) => {
        const isCap = Math.abs(p.x) < (p.y > 0 ? capTop : capBottom);
        const rgb = new THREE.Color(isCap ? cap : p.x < 0 ? left : right).toArray();
        return Array(RING).fill(rgb).flat();
    });
    frame.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    scene.add(new THREE.Mesh(frame, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 })));

    /* ก้าน + cone + ด้าม */
    const bottom = -spec.headLength / 2;
    const { coneLength: cone, gripLength: grip } = spec;
    const addRod = (top: number, bottomRadius: number, length: number, y: number, hex: string) => {
        const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(top, bottomRadius, length, 24),
            new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5 })
        );
        mesh.position.y = y;
        scene.add(mesh);
    };
    const r = spec.shaftDiameter / 2;
    const half = spec.shaftLength / 2;
    addRod(r, r, half + spec.frameWidth / 2, bottom - half / 2 + spec.frameWidth / 4, spec.colors.shaftTop);
    addRod(r, r, half, bottom - half * 1.5, spec.colors.shaftBottom);
    addRod(r + 1, 12, cone, bottom - spec.shaftLength - cone / 2, spec.colors.cone);
    addRod(13, 14, grip, bottom - spec.shaftLength - cone - grip / 2, spec.colors.grip);

    /* เอ็น */
    const lines = stringLines(spec);
    const strings = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.4, 0.4, 1, 6),
        new THREE.MeshStandardMaterial({ color: spec.colors.strings, roughness: 0.6 }),
        lines.length
    );
    strings.frustumCulled = false;
    scene.add(strings);

    /* เงาทรงเดิมก่อนขึงเอ็น */
    const ghost = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(
            outline
                .map((p) => deformPoint(p, spec, shapeDeform(spec, spec.strungLbs, spec.strungLbs, 0)))
                .map((p) => new THREE.Vector3(p.x, p.y, spec.frameDepth / 2 + 1))
        ),
        new THREE.LineBasicMaterial({ color: 0x0000ff })
    );
    scene.add(ghost);

    const glowMap = glowTexture();
    const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.MeshBasicMaterial({ map: glowMap, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    scene.add(glow);

    const render = () => renderer.render(scene, camera);
    controls.addEventListener("change", render);

    const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        render();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const update = (s: SceneState) => {
        const d = shapeDeform(spec, s.mainLbs, s.crossLbs, s.exaggeration);
        buildFrame(spec, frame, d);
        frame.computeBoundingSphere();

        const matrix = new THREE.Matrix4();
        lines.forEach((line, i) => {
            const a = deformPoint(line.from, spec, d);
            const b = deformPoint(line.to, spec, d);
            const dir = new THREE.Vector3(b.x - a.x, b.y - a.y, 0);
            const length = dir.length();
            matrix.compose(
                new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, line.kind === "main" ? 0.4 : -0.4),
                new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()),
                new THREE.Vector3(1, length, 1)
            );
            strings.setMatrixAt(i, matrix);
        });
        strings.instanceMatrix.needsUpdate = true;

        const spot = sweetSpot(spec, s.mainLbs, s.crossLbs);
        glow.visible = s.showSweetSpot;
        glow.position.set(0, spot.y, 1.2);
        glow.scale.set(spot.radiusX, spot.radiusY, 1);
        render();
    };

    /** หัวไม้ / ทั้งอัน */
    const view = (whole: boolean) => {
        const y = whole ? -(spec.shaftLength + spec.coneLength + spec.gripLength) / 2 : 0;
        controls.target.set(0, y, 0);
        camera.position.set(whole ? 200 : 90, y, whole ? 1450 : 620);
        controls.update();
        render();
    };

    const dispose = () => {
        observer.disconnect();
        controls.dispose();
        scene.traverse((o) => {
            if (o instanceof THREE.Mesh || o instanceof THREE.LineLoop) {
                o.geometry.dispose();
                (o.material as THREE.Material).dispose();
            }
        });
        strings.dispose();
        glowMap.dispose();
        renderer.dispose();
        renderer.domElement.remove();
    };

    return { update, view, dispose };
};
