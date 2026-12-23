import * as THREE from "three";

import { coneTexture, flakeTexture, frameTexture, gripTexture, shaftTexture } from "./racketTextures";
import { deformPoint, headOutline, shapeDeform, sweetSpot } from "../../helpers/khueng";
import { bumpersGeometry, eyeletsGeometry, frameGeometry, grommetsGeometry, handleGeometries, stringsGeometry } from "./racketGeometry";

import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { RacketSpec } from "../../configs/khuengRackets";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Point } from "../../helpers/khueng";
import { canHit, dentProfile, impact } from "../../helpers/khuengImpact";
import { createShuttlecock } from "./shuttlecock";
import { throatGeometry } from "./racketThroat";

export type ViewName = "head" | "frame" | "shaft" | "whole" | "hit";

/** ฉายช้ากว่าของจริงกี่เท่า */
export const SLOW_MOTION = 500;
/** เวลาบนจอจากกดจนลูกแตะเอ็น (วินาที) */
export const HIT_DELAY_S = (2.2 * SLOW_MOTION) / 1000;
const HIT_FROM_MS = -2.2;
const SHUTTLE_GONE_MS = 6;
/** ช่วงท้ายพาหัวไม้ที่บิดกลับที่เดิม (ไม่ใช่จังหวะจริง) */
const HIT_TO_MS = 7;

export interface SceneState {
    mainLbs: number;
    crossLbs: number;
    /** คูณการเปลี่ยนรูปให้มองเห็น (1 = ขนาดจริง) */
    exaggeration: number;
    showSweetSpot: boolean;
    /** ความเร็วลูกเทียบกับไม้ตอนกระทบ (m/s) */
    hitSpeed: number;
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

export interface SceneEvents {
    onTap: (p: Point) => void;
    /** ผู้ใช้หมุนหรือซูม — ใช้พาอีกจอขยับตาม */
    onCamera: (position: THREE.Vector3, target: THREE.Vector3) => void;
}

/** วาดเฉพาะตอนมีอะไรเปลี่ยน (หมุน/ปรับค่า/ย่อจอ/ลูกกระทบ) — ไม่กินแบตตอนอยู่นิ่ง */
export const createRacketScene = (host: HTMLElement, spec: RacketSpec, { onTap, onCamera }: SceneEvents) => {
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
    scene.environmentIntensity = 0.8;
    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(200, 300, 500);
    scene.add(key);

    const { art } = spec;
    const maps = {
        frame: frameTexture(spec, renderer, () => render()),
        shaft: shaftTexture(spec, renderer),
        cone: coneTexture(spec, renderer),
        grip: gripTexture(spec, renderer),
        flake: flakeTexture(),
    };
    // เกล็ดขนาดราว 0.1 mm รอบกรอบ
    maps.flake.repeat.set(56, 3);
    /** หัวไม้ทั้งชุด — บิดรอบแกนก้านได้ */
    const headGroup = new THREE.Group();
    scene.add(headGroup);
    const add = (geometry: THREE.BufferGeometry, material: THREE.MeshPhysicalMaterialParameters) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ roughness: 0.4, ...material }));
        scene.add(mesh);
        return mesh;
    };
    const gloss = { clearcoat: 0.7, clearcoatRoughness: 0.18 };
    const metallic = { roughness: 0.5, metalness: 0.55, roughnessMap: maps.flake, metalnessMap: maps.flake, clearcoat: 1, clearcoatRoughness: 0.1 };

    /* ส่วนหัวขยับตามความตึง — เก็บตำแหน่งตั้งต้นไว้คำนวณใหม่ทุกครั้ง */
    const head = [
        add(frameGeometry(spec), { map: maps.frame, ...metallic }),
        add(stringsGeometry(spec), { color: art.strings, roughness: 0.45 }),
        add(grommetsGeometry(spec), { color: art.grommets ?? "#0e0e10", roughness: 0.6 }),
        add(throatGeometry(spec), { color: art.frameBase, ...metallic }),
        add(eyeletsGeometry(spec), { color: art.grommets ?? "#17171a", roughness: 0.42 }),
        add(bumpersGeometry(spec), { color: "#0e0e10", roughness: 0.5 }),
    ].map((mesh) => {
        headGroup.add(mesh); // ย้ายจากฉากมาอยู่ในชุดหัวไม้
        const position = mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
        return { position, base: Float32Array.from(position.array), geometry: mesh.geometry };
    });

    const strings = head[1];
    const shuttle = createShuttlecock();
    scene.add(shuttle.group);

    const parts = handleGeometries(spec);
    add(parts.shaft, { map: maps.shaft, ...gloss });
    add(parts.cone, { map: maps.cone, ...gloss, side: THREE.DoubleSide });
    add(parts.tape, { color: art.tape, roughness: 0.35, side: THREE.DoubleSide });
    add(parts.grip, { map: maps.grip, roughness: 0.9, side: THREE.DoubleSide });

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
    let following = false;
    controls.addEventListener("change", () => {
        render();
        if (!following) onCamera(camera.position, controls.target);
    });

    const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        renderer.setSize(w, h);
        const reshaped = Math.abs(camera.aspect / (w / h) - 1) > 0.1;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (reshaped) view(currentView); // สัดส่วนจอเปลี่ยน จัดให้ไม้อยู่ในกรอบใหม่
        else render();
    };
    let currentView: ViewName = "head";

    let current: SceneState | undefined;
    let frame = 0;

    /** ดันเอ็นไปด้านหลังตามสัดส่วนของแต่ละจุด (mm) */
    const dent = (depth: number, profile?: Float32Array) => {
        const { position, base } = strings;
        for (let i = 0; i < position.count; i++) position.setZ(i, base[i * 3 + 2] - (profile ? depth * profile[i] : 0));
        position.needsUpdate = true;
    };

    const stopHit = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        dent(0);
        headGroup.rotation.y = 0;
        shuttle.fade(0);
        glow.visible = !!current?.showSweetSpot;
    };

    const hit = (point: Point) => {
        if (!current) return;
        stopHit();
        const { mainLbs, crossLbs, hitSpeed } = current;
        const motion = impact(spec, { mainLbs, crossLbs, speed: hitSpeed, hit: point });
        const at = dentProfile(spec, point);
        const { base, position } = strings;
        const profile = Float32Array.from({ length: position.count }, (_, i) => at({ x: base[i * 3], y: base[i * 3 + 1] }));
        glow.visible = false;
        let start: number | undefined;
        const step = (now: number) => {
            start ??= now;
            const ms = HIT_FROM_MS + (now - start) / SLOW_MOTION;
            if (ms >= HIT_TO_MS) {
                stopHit();
                render();
                return;
            }
            const moment = motion.at(ms);
            dent(moment.strings, profile);
            const settle = THREE.MathUtils.smoothstep(ms, SHUTTLE_GONE_MS, HIT_TO_MS);
            headGroup.rotation.y = THREE.MathUtils.degToRad(moment.twist) * (1 - settle);
            // ลูกถอยตามหน้าไม้ที่บิดจนกว่าจะหลุดออก
            const carried = point.x * Math.sin(THREE.MathUtils.degToRad(motion.at(Math.min(ms, motion.contactMs)).twist));
            shuttle.group.position.set(point.x, point.y, 0.7 - moment.shuttle - carried);
            shuttle.fade(Math.max(0, Math.min(1, (ms - HIT_FROM_MS) / 0.4, (SHUTTLE_GONE_MS - ms) / 1.2)));
            render();
            frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
    };

    /* แตะเอ็น = ตีตรงนั้น · ลาก = หมุนตามเดิม */
    const { domElement } = renderer;
    let down: { x: number; y: number; id: number } | undefined;
    const onDown = (e: PointerEvent) => {
        down = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined;
    };
    const onUp = (e: PointerEvent) => {
        const tapped = down?.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6;
        down = undefined;
        if (!tapped) return;
        const box = domElement.getBoundingClientRect();
        const ray = new THREE.Raycaster();
        ray.setFromCamera(
            new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2),
            camera
        );
        const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1)), new THREE.Vector3());
        if (p && canHit(spec, p)) onTap({ x: p.x, y: p.y });
    };
    domElement.addEventListener("pointerdown", onDown);
    domElement.addEventListener("pointerup", onUp);

    const update = (s: SceneState) => {
        current = s;
        stopHit();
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
        currentView = name;
        // จอแคบ: ถอยกล้องให้เห็นครบทั้งความกว้าง
        const back = name === "head" || name === "hit" ? Math.max(1, 0.8 / camera.aspect) : 1;
        const below = spec.headLength / 2;
        const facing = THREE.MathUtils.degToRad(art.shaftFacing);
        const middle = -(spec.shaftLength + spec.coneLength + spec.gripLength) / 2;
        // [จุดที่มอง, ระยะกล้องจากจุดนั้น]
        const views: Record<ViewName, [[number, number, number], [number, number, number]]> = {
            head: [[0, 0, 0], [70, 0, 560]],
            frame: [[spec.headWidth * 0.42, -spec.headLength * 0.2, 0], [60, -10, 170]],
            shaft: [[0, -below - spec.shaftLength * 0.5, 0], [336 * Math.sin(facing), 0, 336 * Math.cos(facing)]],
            whole: [[0, middle, 0], [180, 0, 1400]],
            hit: [[0, 0, 15], [470, -110, 235]],
        };
        const [target, offset] = views[name];
        controls.target.set(...target);
        camera.position.set(...target).add(new THREE.Vector3(...offset).multiplyScalar(back));
        controls.update();
        render();
    };

    const follow = (position: THREE.Vector3, target: THREE.Vector3) => {
        following = true;
        camera.position.copy(position);
        controls.target.copy(target);
        controls.update();
        following = false;
        render();
    };

    // เตรียม shader ของลูกไว้ก่อน ไม่ให้ภาพสะดุดตอนปล่อยลูกครั้งแรก
    shuttle.fade(1);
    renderer.compile(scene, camera);
    shuttle.fade(0);

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    const dispose = () => {
        cancelAnimationFrame(frame);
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

    return { update, view, hit, follow, dispose };
};
