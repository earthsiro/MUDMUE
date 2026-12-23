import * as THREE from "three";

import { bumpersGeometry, eyeletsGeometry, frameGeometry, grommetsGeometry, handleGeometries, stringsGeometry } from "./racketGeometry";
import { coneTexture, flakeTexture, frameTexture, gripTexture, shaftTexture } from "./racketTextures";

import type { RacketSpec } from "../../configs/khuengRackets";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { throatGeometry } from "./racketThroat";

export const createRenderer = (host: HTMLElement) => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.85;
    host.appendChild(renderer.domElement);
    return renderer;
};

/** แสงห้องจำลอง ให้ผิวเคลือบมีเงาสะท้อน — คืนของที่ต้อง dispose */
export const lightRoom = (scene: THREE.Scene, renderer: THREE.WebGLRenderer) => {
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
    return environment;
};

/** ไม้หนึ่งอันตามสเปก จุดกำเนิดอยู่กลางหัว · onReady = รูปลายกรอบโหลดเสร็จ ให้วาดใหม่ */
export const createRacketModel = (spec: RacketSpec, renderer: THREE.WebGLRenderer, onReady: () => void) => {
    const { art } = spec;
    const maps = {
        frame: frameTexture(spec, renderer, onReady),
        shaft: shaftTexture(spec, renderer),
        cone: coneTexture(spec, renderer),
        grip: gripTexture(spec, renderer),
        flake: flakeTexture(),
    };
    // เกล็ดขนาดราว 0.1 mm รอบกรอบ
    maps.flake.repeat.set(56, 3);
    const group = new THREE.Group();
    /** หัวไม้ทั้งชุด — บิดรอบแกนก้านได้ */
    const headGroup = new THREE.Group();
    group.add(headGroup);
    const add = (to: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.MeshPhysicalMaterialParameters) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ roughness: 0.4, ...material }));
        to.add(mesh);
        return mesh;
    };
    const gloss = { clearcoat: 0.7, clearcoatRoughness: 0.18 };
    const metallic = { roughness: 0.5, metalness: 0.55, roughnessMap: maps.flake, metalnessMap: maps.flake, clearcoat: 1, clearcoatRoughness: 0.1 };

    const head = [
        add(headGroup, frameGeometry(spec), { map: maps.frame, ...metallic }),
        add(headGroup, stringsGeometry(spec), { color: art.strings, roughness: 0.45 }),
        add(headGroup, grommetsGeometry(spec), { color: art.grommets ?? "#0e0e10", roughness: 0.6 }),
        add(headGroup, throatGeometry(spec), { color: art.frameBase, ...metallic }),
        add(headGroup, eyeletsGeometry(spec), { color: art.grommets ?? "#17171a", roughness: 0.42 }),
        add(headGroup, bumpersGeometry(spec), { color: "#0e0e10", roughness: 0.5 }),
    ];

    const parts = handleGeometries(spec);
    add(group, parts.shaft, { map: maps.shaft, ...gloss });
    add(group, parts.cone, { map: maps.cone, ...gloss, side: THREE.DoubleSide });
    add(group, parts.tape, { color: art.tape, roughness: 0.35, side: THREE.DoubleSide });
    add(group, parts.grip, { map: maps.grip, roughness: 0.9, side: THREE.DoubleSide });

    return {
        group,
        headGroup,
        /** ชิ้นที่ขยับตามความตึง · ชิ้นที่สองคือเอ็น */
        head,
        dispose: () => Object.values(maps).forEach((m) => m.dispose()),
    };
};

export const disposeMeshes = (scene: THREE.Scene) =>
    scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.LineLoop) {
            o.geometry.dispose();
            (o.material as THREE.Material).dispose();
        }
    });
