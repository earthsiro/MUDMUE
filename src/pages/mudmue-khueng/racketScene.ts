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
import { createTensionDial } from "./tensionDial";
import { dialValue, onDialTrack } from "../../helpers/khuengDial";
import { LBS } from "./khuengControls";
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
    /** วงแหวนปรับความตึงรอบหัวไม้ */
    showDial?: boolean;
}

/** พื้นที่ขอบจอที่มีแผงลอยทับอยู่ (px) — ไม้จะจัดกลางส่วนที่เหลือ */
export interface Inset {
    top: number;
    bottom: number;
}

/** ตำแหน่งบนจอ (px) ของสิ่งที่ป้าย HTML ไปเกาะ · null = ไม่ต้องแสดง */
export interface Anchors {
    dial: Point | null;
    dent: Point | null;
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
    /** ลากวงแหวนไปค่าใหม่ */
    onDial?: (lbs: number) => void;
    /** เรียกหลังวาดทุกครั้ง */
    onAnchors?: (anchors: Anchors) => void;
}

/** วาดเฉพาะตอนมีอะไรเปลี่ยน (หมุน/ปรับค่า/ย่อจอ/ลูกกระทบ) — ไม่กินแบตตอนอยู่นิ่ง */
export const createRacketScene = (host: HTMLElement, spec: RacketSpec, { onTap, onCamera, onDial, onAnchors }: SceneEvents) => {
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
    controls.maxDistance = 2600;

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

    const dial = createTensionDial();
    dial.group.visible = false;
    scene.add(dial.group);
    let dentAt: THREE.Vector3 | null = null;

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

    const onScreen = (p: THREE.Vector3): Point => {
        const { x, y } = p.clone().project(camera);
        return { x: ((x + 1) / 2) * host.clientWidth, y: ((1 - y) / 2) * host.clientHeight };
    };
    const render = () => {
        renderer.render(scene, camera);
        onAnchors?.({
            dial: dial.group.visible ? onScreen(dial.handle) : null,
            dent: dentAt && onScreen(dentAt),
        });
    };
    let following = false;
    controls.addEventListener("change", () => {
        render();
        if (!following) onCamera(camera.position, controls.target);
    });

    let inset: Inset = { top: 0, bottom: 0 };
    /** เลื่อนภาพให้กลางไม้อยู่กลางพื้นที่ที่ไม่โดนแผงทับ (px) */
    let shift = 0;
    const applyShift = (px: number) => {
        shift = px;
        const { clientWidth: w, clientHeight: h } = host;
        camera.setViewOffset(w, h, 0, px, w, h);
    };
    const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        renderer.setSize(w, h);
        const reshaped = Math.abs(camera.aspect / (w / h) - 1) > 0.1;
        camera.aspect = w / h;
        applyShift(shift);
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
        dentAt = null;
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
            const deepest = ms >= motion.contactMs * 0.4 && ms < SHUTTLE_GONE_MS;
            dentAt = deepest ? new THREE.Vector3(point.x, point.y, -moment.strings) : null;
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
    /** จุดบนระนาบหน้าไม้ที่นิ้วชี้อยู่ */
    const pointAt = (e: PointerEvent) => {
        const box = domElement.getBoundingClientRect();
        const ray = new THREE.Raycaster();
        ray.setFromCamera(
            new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2),
            camera
        );
        return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1)), new THREE.Vector3());
    };

    /* ลากวงแหวน — ดักก่อนถึงตัวหมุนกล้อง (ฟังที่กล่องแม่ช่วง capture) */
    let dialPointer: number | undefined;
    const turnDial = (e: PointerEvent) => {
        const p = pointAt(e);
        if (!p || !current) return;
        const lbs = dialValue(p, LBS, current.mainLbs);
        if (lbs !== current.mainLbs) onDial?.(lbs);
    };
    const onDialDown = (e: PointerEvent) => {
        if (!dial.group.visible || !e.isPrimary || e.target !== domElement) return;
        const p = pointAt(e);
        if (!p || !onDialTrack(p, LBS)) return;
        e.stopPropagation();
        dialPointer = e.pointerId;
        domElement.setPointerCapture(e.pointerId);
        turnDial(e);
    };
    const onDialMove = (e: PointerEvent) => {
        if (dialPointer === e.pointerId) {
            e.stopPropagation();
            turnDial(e);
        } else if (dial.group.visible && e.pointerType === "mouse" && e.buttons === 0) {
            const p = pointAt(e);
            domElement.style.cursor = p && onDialTrack(p, LBS) ? "grab" : "";
        }
    };
    const onDialEnd = (e: PointerEvent) => {
        if (dialPointer !== e.pointerId) return;
        e.stopPropagation();
        dialPointer = undefined;
    };
    host.addEventListener("pointerdown", onDialDown, true);
    host.addEventListener("pointermove", onDialMove, true);
    host.addEventListener("pointerup", onDialEnd, true);
    host.addEventListener("pointercancel", onDialEnd, true);

    let down: { x: number; y: number; id: number } | undefined;
    const onDown = (e: PointerEvent) => {
        cancelAnimationFrame(tween); // ผู้ใช้จับไม้แล้ว ไม่แย่งกล้อง
        down = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined;
    };
    const onUp = (e: PointerEvent) => {
        const tapped = down?.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6;
        down = undefined;
        if (!tapped) return;
        const p = pointAt(e);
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

        dial.group.visible = !!s.showDial;
        dial.set(s.mainLbs);

        const spot = sweetSpot(spec, s.mainLbs, s.crossLbs);
        glow.visible = s.showSweetSpot;
        glow.position.set(0, spot.y, 1.2);
        glow.scale.set(spot.radiusX, spot.radiusY, 1);
        render();
    };

    let tween = 0;
    const view = (name: ViewName, animate = false) => {
        currentView = name;
        const below = spec.headLength / 2;
        const facing = THREE.MathUtils.degToRad(art.shaftFacing);
        const middle = -(spec.shaftLength + spec.coneLength + spec.gripLength) / 2;
        const dialled = !!current?.showDial;
        // [จุดที่มอง, ระยะกล้องจากจุดนั้น, กว้าง×สูงที่ต้องเห็นครบ (mm)]
        const views: Record<ViewName, [[number, number, number], [number, number, number], [number, number]?]> = {
            head: dialled ? [[0, 24, 0], [0, 0, 560], [356, 300]] : [[0, 0, 0], [70, 0, 560], [240, 300]],
            frame: [[spec.headWidth * 0.42, -spec.headLength * 0.2, 0], [60, -10, 170]],
            shaft: [[0, -below - spec.shaftLength * 0.5, 0], [336 * Math.sin(facing), 0, 336 * Math.cos(facing)]],
            whole: [[0, middle, 0], [180, 0, 1400], [240, 740]],
            hit: [[0, 0, 15], [470, -110, 235], [230, 288]],
        };
        const [at, from, box] = views[name];
        const target = new THREE.Vector3(...at);
        const offset = new THREE.Vector3(...from);
        if (box) {
            const seen = 2 * offset.length() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
            const free = 1 - (inset.top + inset.bottom) / Math.max(1, host.clientHeight);
            offset.multiplyScalar(Math.max(box[1] / (seen * Math.max(0.3, free)), box[0] / (seen * camera.aspect)));
        }

        cancelAnimationFrame(tween);
        const goal = (inset.bottom - inset.top) / 2;
        const startShift = shift;
        const place = (t: THREE.Vector3, o: THREE.Vector3, px: number) => {
            applyShift(px);
            controls.target.copy(t);
            camera.position.copy(t).add(o);
            controls.update();
            render();
        };
        if (!animate) return place(target, offset, goal);

        /* โคจรไปหามุมใหม่ ไม่ตัดผ่านตัวไม้ */
        const startTarget = controls.target.clone();
        const a = new THREE.Spherical().setFromVector3(camera.position.clone().sub(startTarget));
        const b = new THREE.Spherical().setFromVector3(offset);
        const turn = THREE.MathUtils.euclideanModulo(b.theta - a.theta + Math.PI, Math.PI * 2) - Math.PI;
        let start: number | undefined;
        const step = (now: number) => {
            start ??= now;
            const t = Math.min(1, (now - start) / 700);
            const k = 1 - (1 - t) ** 4;
            const { lerp } = THREE.MathUtils;
            place(
                startTarget.clone().lerp(target, k),
                new THREE.Vector3().setFromSphericalCoords(lerp(a.radius, b.radius, k), lerp(a.phi, b.phi, k), a.theta + turn * k),
                lerp(startShift, goal, k)
            );
            if (t < 1) tween = requestAnimationFrame(step);
        };
        tween = requestAnimationFrame(step);
    };

    const setInset = (next: Inset, animate = false) => {
        if (next.top === inset.top && next.bottom === inset.bottom) return;
        inset = next;
        view(currentView, animate);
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
        cancelAnimationFrame(tween);
        host.removeEventListener("pointerdown", onDialDown, true);
        host.removeEventListener("pointermove", onDialMove, true);
        host.removeEventListener("pointerup", onDialEnd, true);
        host.removeEventListener("pointercancel", onDialEnd, true);
        dial.dispose();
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

    return { update, view, hit, follow, setInset, dispose };
};
