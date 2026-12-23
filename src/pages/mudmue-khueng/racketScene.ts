import * as THREE from "three";

import { coneTexture, frameTexture, shaftTexture } from "./racketTextures";
import { deformPoint, headOutline, shapeDeform, stringLines, sweetSpot } from "../../helpers/khueng";
import { bumpersGeometry, frameGeometry, grommetsGeometry, handleGeometries, stringsGeometry } from "./racketGeometry";

import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { RacketSpec } from "../../configs/khuengRackets";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type ViewName = "head" | "frame" | "shaft" | "whole";

export interface SceneState {
    mainLbs: number;
    crossLbs: number;
    /** คูณการเปลี่ยนรูปให้มองเห็น (1 = ขนาดจริง) */
    exaggeration: number;
    showSweetSpot: boolean;
}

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
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.85;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 10, 5000);
        const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.zoomToCursor = true; // ซูมเข้าหาจุดที่ชี้ ดูลายใกล้ ๆ ได้ทุกตำแหน่ง
    controls.minDistance = 60;
    controls.maxDistance = 1800;

    /* แสงห้องจำลอง ให้ผิวเคลือบมีเงาสะท้อน */
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.03);
    room.dispose();
    pmrem.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.6;
    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(200, 300, 500);
    scene.add(key);

    const { art } = spec;
    const maps = {
        frame: frameTexture(spec, stringLines(spec).flatMap((l) => [l.from, l.to]), renderer, () => render()),
        shaft: shaftTexture(spec, renderer),
        cone: coneTexture(spec, renderer),
    };
    const add = (geometry: THREE.BufferGeometry, material: THREE.MeshPhysicalMaterialParameters) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ roughness: 0.4, ...material }));
        scene.add(mesh);
        return mesh;
    };
    const gloss = { clearcoat: 0.7, clearcoatRoughness: 0.18 };

    /* ส่วนหัวขยับตามความตึง — เก็บตำแหน่งตั้งต้นไว้คำนวณใหม่ทุกครั้ง */
    const head = [
        add(frameGeometry(spec), { map: maps.frame, ...gloss }),
        add(stringsGeometry(spec), { color: art.strings, roughness: 0.45 }),
        add(grommetsGeometry(spec), { color: "#0e0e10", roughness: 0.6 }),
        add(bumpersGeometry(spec), { color: "#0e0e10", roughness: 0.5 }),
    ].map((mesh) => {
        const position = mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
        return { position, base: Float32Array.from(position.array), geometry: mesh.geometry };
    });

    const parts = handleGeometries(spec);
    add(parts.throat, { color: art.frameBase, ...gloss, side: THREE.DoubleSide });
    add(parts.shaft, { map: maps.shaft, ...gloss });
    add(parts.cone, { map: maps.cone, ...gloss, side: THREE.DoubleSide });
    add(parts.tape, { color: art.tape, roughness: 0.35, side: THREE.DoubleSide });
    add(parts.grip, { color: art.grip, roughness: 0.9, side: THREE.DoubleSide });

    /* เงาทรงเดิมก่อนขึงเอ็น */
    const ghost = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(
            headOutline(spec)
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
        head.forEach(({ position, base, geometry }) => {
            for (let i = 0; i < position.count; i++) {
                const p = deformPoint({ x: base[i * 3], y: base[i * 3 + 1] }, spec, d);
                position.setXY(i, p.x, p.y);
            }
            position.needsUpdate = true;
            geometry.computeBoundingSphere();
        });

        // ที่ขนาดจริงเส้นนี้แทบทับกรอบพอดี มีแต่จะบังลาย
        ghost.visible = s.exaggeration > 1;

        const spot = sweetSpot(spec, s.mainLbs, s.crossLbs);
        glow.visible = s.showSweetSpot;
        glow.position.set(0, spot.y, 1.2);
        glow.scale.set(spot.radiusX, spot.radiusY, 1);
        render();
    };

    const view = (name: ViewName) => {
        const below = spec.headLength / 2;
        const middle = -(spec.shaftLength + spec.coneLength + spec.gripLength) / 2;
        // [จุดที่มอง, ระยะกล้องจากจุดนั้น]
        const views: Record<ViewName, [[number, number, number], [number, number, number]]> = {
            head: [[0, 0, 0], [70, 0, 560]],
            frame: [[spec.headWidth * 0.42, -spec.headLength * 0.2, 0], [60, -10, 170]],
            shaft: [[0, -below - spec.shaftLength * 0.5, 0], [270, 0, 200]],
            whole: [[0, middle, 0], [180, 0, 1400]],
        };
        const [target, offset] = views[name];
        controls.target.set(...target);
        camera.position.set(...target).add(new THREE.Vector3(...offset));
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
        Object.values(maps).forEach((m) => m.dispose());
        environment.dispose();
        glowMap.dispose();
        renderer.dispose();
        renderer.domElement.remove();
    };

    return { update, view, dispose };
};
