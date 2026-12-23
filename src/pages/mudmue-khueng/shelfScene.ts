import * as THREE from "three";

import { createRacketModel, createRenderer, disposeMeshes, lightRoom } from "./racketModel";

import type { Inset } from "./racketScene";
import type { RacketSpec } from "../../configs/khuengRackets";
import { color } from "../../styles/theme";

const SPACING = 235;
const RAIL_Y = -152;

interface ShelfEvents {
    /** ปัดหรือแตะจนไม้อันใหม่มาอยู่กลาง */
    onIndex: (index: number) => void;
    /** แตะอันที่อยู่กลาง */
    onChoose: () => void;
}

/** ชั้นวางไม้: ปัดซ้ายขวา อันกลางยื่นออกมาหาและหันหน้าตรง — วาดเฉพาะตอนขยับ */
export const createShelfScene = (
    host: HTMLElement,
    rackets: RacketSpec[],
    startIndex: number,
    { onIndex, onChoose }: ShelfEvents
) => {
    const renderer = createRenderer(host);
    const { domElement } = renderer;
    const scene = new THREE.Scene();
    const environment = lightRoom(scene, renderer);
    const camera = new THREE.PerspectiveCamera(30, 1, 10, 6000);

    /* ราวแขวน */
    const world = new THREE.Group();
    scene.add(world);
    const metal = new THREE.MeshPhysicalMaterial({ color: color.blobLilac, metalness: 0.7, roughness: 0.25 });
    const span = SPACING * (rackets.length + 19);
    for (const y of [RAIL_Y, RAIL_Y - 14]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, span, 20).rotateZ(Math.PI / 2), metal);
        rod.position.set((SPACING * (rackets.length - 1)) / 2, y, -26);
        world.add(rod);
    }

    const last = rackets.length - 1;
    const slots = rackets.map((_, i) => {
        const slot = new THREE.Group();
        slot.position.x = i * SPACING;
        world.add(slot);
        return slot;
    });

    let at = startIndex;
    let goal = startIndex;
    let index = startIndex;
    let frame = 0;
    let visibleWidth = 1;
    let inset: Inset = { top: 0, bottom: 0 };

    const render = () => {
        world.position.x = -at * SPACING;
        slots.forEach((slot, i) => {
            const away = THREE.MathUtils.clamp(i - at, -1, 1);
            slot.position.z = 90 * (1 - Math.abs(away)) ** 2;
            slot.rotation.y = -away * 0.6;
        });
        renderer.render(scene, camera);
    };

    const settle = () => {
        cancelAnimationFrame(frame);
        let before: number | undefined;
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const step = (now: number) => {
            const dt = Math.min(0.05, (now - (before ?? now)) / 1000);
            before = now;
            at = still ? goal : THREE.MathUtils.damp(at, goal, 9, dt);
            if (Math.abs(goal - at) < 0.001) at = goal;
            render();
            if (at !== goal) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
    };

    const go = (next: number) => {
        goal = THREE.MathUtils.clamp(next, 0, last);
        if (goal !== index) {
            index = goal;
            onIndex(goal);
        }
        settle();
    };

    const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        // ให้ไม้ทั้งอัน (675 mm) พอดีช่องว่างระหว่างแถบบนกับแถบล่าง
        const free = Math.max(0.3, 1 - (inset.top + inset.bottom) / h);
        const tall = 730 / free;
        visibleWidth = tall * camera.aspect;
        const distance = tall / 2 / Math.tan(THREE.MathUtils.degToRad(15)) + 90;
        camera.position.set(0, -212, distance);
        camera.setViewOffset(w, h, 0, (inset.bottom - inset.top) / 2, w, h);
        render();
    };

    /* ปัด = เลื่อนชั้น · แตะ = ไปอันนั้น หรือเลือกถ้าอยู่กลางแล้ว */
    let drag: { id: number; startX: number; startAt: number; x: number; time: number; speed: number } | undefined;
    const onDown = (e: PointerEvent) => {
        if (!e.isPrimary) return;
        cancelAnimationFrame(frame);
        domElement.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, startX: e.clientX, startAt: at, x: e.clientX, time: e.timeStamp, speed: 0 };
    };
    const perPixel = () => visibleWidth / SPACING / host.clientWidth;
    const onMove = (e: PointerEvent) => {
        if (drag?.id !== e.pointerId) return;
        const dt = Math.max(1, e.timeStamp - drag.time);
        drag.speed = 0.6 * drag.speed + (0.4 * (drag.x - e.clientX) * perPixel()) / dt;
        drag.x = e.clientX;
        drag.time = e.timeStamp;
        at = THREE.MathUtils.clamp(drag.startAt + (drag.startX - e.clientX) * perPixel(), -0.35, last + 0.35);
        render();
    };
    const onUp = (e: PointerEvent) => {
        if (drag?.id !== e.pointerId) return;
        const { startX, speed, time } = drag;
        drag = undefined;
        if (e.type === "pointerup" && Math.abs(e.clientX - startX) < 6) {
            const box = domElement.getBoundingClientRect();
            const tapped = Math.round(at + (e.clientX - box.left - box.width / 2) * perPixel());
            if (tapped === index) onChoose();
            return go(tapped);
        }
        const flung = e.timeStamp - time < 80 ? speed * 160 : 0;
        go(Math.round(at + THREE.MathUtils.clamp(flung, -1, 1)));
    };
    domElement.addEventListener("pointerdown", onDown);
    domElement.addEventListener("pointermove", onMove);
    domElement.addEventListener("pointerup", onUp);
    domElement.addEventListener("pointercancel", onUp);

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    /* สร้างทีละอันจากใกล้ไปไกล หน้าจอจึงไม่ค้างรอครบทุกอัน */
    const models: ReturnType<typeof createRacketModel>[] = [];
    const queue = rackets.map((_, i) => i).sort((a, b) => Math.abs(a - startIndex) - Math.abs(b - startIndex));
    let building = 0;
    const buildNext = () => {
        const i = queue.shift();
        if (i === undefined) return;
        const model = createRacketModel(rackets[i], renderer, render);
        models.push(model);
        slots[i].add(model.group);
        render();
        building = window.setTimeout(buildNext, 16);
    };
    buildNext();

    return {
        go,
        setInset: (next: Inset) => {
            inset = next;
            resize();
        },
        dispose: () => {
            cancelAnimationFrame(frame);
            clearTimeout(building);
            observer.disconnect();
            disposeMeshes(scene);
            models.forEach((m) => m.dispose());
            environment.dispose();
            renderer.dispose();
            domElement.remove();
        },
    };
};
