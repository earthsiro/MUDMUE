import * as THREE from "three";

import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const FEATHERS = 16;
const CORK_RADIUS = 13;

/** ลูกขนไก่ (mm) — ปลายหัวคอร์กอยู่ที่จุดกำเนิด หัวชี้ไปทาง −z */
export const createShuttlecock = () => {
    const materials = {
        cork: new THREE.MeshStandardMaterial({ color: "#f4efe4", roughness: 0.7, transparent: true }),
        band: new THREE.MeshStandardMaterial({ color: "#1f7a4d", roughness: 0.6, transparent: true }),
        feather: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, side: THREE.DoubleSide, transparent: true }),
        stem: new THREE.MeshStandardMaterial({ color: "#e6dcc6", roughness: 0.7, transparent: true }),
    };
    const group = new THREE.Group();
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => group.add(new THREE.Mesh(geometry, material));

    const dome = Array.from({ length: 13 }, (_, i) => {
        const t = (i / 12) * (Math.PI / 2);
        return new THREE.Vector2(CORK_RADIUS * Math.sin(t), CORK_RADIUS * (1 - Math.cos(t)));
    });
    // Lathe หมุนรอบ y แล้วค่อยพลิกให้ y กลายเป็น z
    add(new THREE.LatheGeometry([...dome, new THREE.Vector2(13, 25), new THREE.Vector2(0, 25.5)], 40).rotateX(Math.PI / 2), materials.cork);
    add(new THREE.CylinderGeometry(13.15, 13.15, 3, 40, 1, true).rotateX(Math.PI / 2).translate(0, 0, 21), materials.band);

    /* ก้านขนบานจากรัศมี 10 ที่คอร์กไป 32 ที่ปลาย */
    const at = (z: number) => 10 + ((z - 25) / 62) * 22;
    const lean = Math.atan2(22, 62);
    const vane = new THREE.Shape();
    vane.moveTo(-1, 0);
    vane.bezierCurveTo(-7, 6, -7.5, 26, -5, 34);
    vane.quadraticCurveTo(0, 38, 5, 34);
    vane.bezierCurveTo(7.5, 26, 7, 6, 1, 0);
    const around = (geometry: THREE.BufferGeometry, i: number) => geometry.rotateZ((i / FEATHERS) * Math.PI * 2);
    const each = (make: () => THREE.BufferGeometry) =>
        mergeGeometries(Array.from({ length: FEATHERS }, (_, i) => around(make(), i)));

    add(
        each(() =>
            new THREE.ShapeGeometry(vane, 8)
                .rotateY(0.22) // ขนเกยกันเป็นเกลียว
                .rotateX(Math.PI / 2 - lean)
                .translate(0, at(52), 52)
        ),
        materials.feather
    );
    add(
        mergeGeometries([
            each(() => new THREE.CylinderGeometry(0.45, 0.8, 66, 6).rotateX(Math.PI / 2 - lean).translate(0, at(55), 55)),
            ...[36, 46].map((z) => new THREE.TorusGeometry(at(z), 0.5, 6, 48).translate(0, 0, z)),
        ].map((g) => g.toNonIndexed())),
        materials.stem
    );

    group.visible = false;
    return {
        group,
        fade: (opacity: number) => {
            group.visible = opacity > 0;
            Object.values(materials).forEach((m) => (m.opacity = opacity));
        },
    };
};
