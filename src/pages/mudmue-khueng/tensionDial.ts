import * as THREE from "three";

import { DIAL, dialAngle } from "../../helpers/khuengDial";

import { LBS } from "./khuengControls";
import { color } from "../../styles/theme";

const SEGMENTS = ((LBS.max - LBS.min) / LBS.step) * 4;

/** วงแหวนบอกความตึงรอบหัวไม้ อยู่ในฉากเดียวกับไม้ จึงหมุนและซูมตามกัน */
export const createTensionDial = () => {
    const group = new THREE.Group();
    const flat = (hex: string, opacity = 1) =>
        new THREE.MeshBasicMaterial({ color: hex, opacity, transparent: opacity < 1, side: THREE.DoubleSide, toneMapped: false });
    const arc = (half: number, material: THREE.Material) => {
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(DIAL.radius - half, DIAL.radius + half, SEGMENTS, 1, Math.PI - DIAL.start, DIAL.sweep),
            material
        );
        ring.scale.x = -1; // RingGeometry วนทวนเข็ม กลับด้านให้ค่าเพิ่มตามเข็ม
        group.add(ring);
        return ring;
    };
    arc(1.6, flat(color.lineHover, 0.55));
    const fill = arc(2.2, flat(color.primary));
    fill.position.z = 0.3;

    const ticks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), flat(color.muted), LBS.max - LBS.min + 1);
    const place = new THREE.Object3D();
    const labels: THREE.CanvasTexture[] = [];
    for (let lbs = LBS.min; lbs <= LBS.max; lbs++) {
        const angle = dialAngle(lbs, LBS);
        const major = lbs % 5 === 0;
        const long = major ? 6 : 3;
        const r = DIAL.radius - 5 - long / 2;
        place.position.set(r * Math.cos(angle), r * Math.sin(angle), 0);
        place.rotation.z = angle;
        place.scale.set(long, major ? 1 : 0.6, 1);
        place.updateMatrix();
        ticks.setMatrixAt(lbs - LBS.min, place.matrix);
        if (!major) continue;

        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 96;
        const ctx = canvas.getContext("2d")!;
        ctx.font = "600 52px 'Noto Sans Thai', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = color.muted;
        ctx.fillText(String(lbs), 48, 50);
        const map = new THREE.CanvasTexture(canvas);
        map.colorSpace = THREE.SRGBColorSpace;
        labels.push(map);
        const label = new THREE.Mesh(
            new THREE.PlaneGeometry(17, 17),
            new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
        );
        label.position.set((DIAL.radius + 13) * Math.cos(angle), (DIAL.radius + 13) * Math.sin(angle), 0);
        group.add(label);
    }
    group.add(ticks);

    /** จุดที่ป้ายตัวเลข (HTML) ไปเกาะ */
    const handle = new THREE.Vector3();
    return {
        group,
        handle,
        set: (lbs: number) => {
            const angle = dialAngle(lbs, LBS);
            handle.set(DIAL.radius * Math.cos(angle), DIAL.radius * Math.sin(angle), 0);
            fill.geometry.setDrawRange(0, Math.round(((lbs - LBS.min) / (LBS.max - LBS.min)) * SEGMENTS) * 6);
        },
        dispose: () => {
            labels.forEach((map) => map.dispose());
            ticks.dispose();
        },
    };
};
