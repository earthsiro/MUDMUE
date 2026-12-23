import halbertec7000Frame from "../assets/khueng/halbertec-7000-frame.png";

/**
 * ลายบนไม้แต่ละรุ่น — ตั้งใจไม่ใส่โลโก้แบรนด์
 *
 * ลายกรอบเป็นภาพ 4 สีที่คลี่และแยกสีมาจากรูปไม้จริง: แกนนอน = รอบหัวตามเข็มจากยอดหัว 0–360°,
 * แกนตั้ง = ขอบนอก → ขอบใน · ลายก้านวาดจากตัวเลขด้านล่าง
 */
export interface Decal {
    color: string;
    /** [องศารอบก้าน (0 = ด้านหน้า, 90 = ขวา, -90 = ซ้าย), mm จากโคนหัว] */
    points: [number, number][];
}

export interface RacketArtwork {
    frame: string;
    /** สีพื้นกรอบกับคอไม้ (และตอนที่ภาพลายยังโหลดไม่เสร็จ) */
    frameBase: string;
    /** ตัวหนังสือบนกรอบ — from/to เป็นองศาตามเข็มจากยอดหัว */
    frameText: { text: string; color: string; from: number; to: number }[];
    shaftBase: string;
    shaft: Decal[];
    /** ตัวหนังสือตามแนวก้าน — from/to เป็น mm จากโคนหัว, size เป็นความสูงตัวอักษร mm */
    shaftText: { text: string; color: string; angle: number; from: number; to: number; size: number }[];
    cone: string;
    coneDot?: { color: string; angle: number };
    tape: string;
    grip: string;
    strings: string;
}

const TEAL = "#1b8a7c";
const DEEP_TEAL = "#0d4a48";
const ORANGE = "#f2561a";
const WHITE = "#ebe8e2";
const BLACK = "#121114";
const GREY = "#77727a";

/** ลายที่เหมือนกันทั้งด้านหน้าและด้านหลังก้าน (สะท้อนข้ามแถบมืดด้านซ้าย) */
const bothFaces = (decals: Decal[]): Decal[] => [
    ...decals,
    ...decals.map((d) => ({ ...d, points: d.points.map(([a, mm]): [number, number] => [-180 - a, mm]) })),
];

export const halbertec7000Art: RacketArtwork = {
    frame: halbertec7000Frame,
    frameBase: BLACK,
    frameText: [
        { text: "HALBERTEC", color: TEAL, from: 73, to: 94 },
        { text: "HALBERTEC", color: ORANGE, from: 266, to: 287 },
    ],
    shaftBase: WHITE,
    shaft: [
        // คอดำไล่เฉียงเข้าหาพื้นขาว
        { color: BLACK, points: [[-270, -5], [90, -5], [90, 36], [55, 44], [0, 66], [-30, 78], [-150, 78], [-180, 66], [-235, 44], [-270, 36]] },
        // แถบทรงกริชด้านซ้าย ปลายแหลมชี้ลงหาด้าม
        { color: DEEP_TEAL, points: [[-150, 60], [-30, 60], [-30, 150], [-48, 172], [-90, 188], [-132, 172], [-150, 150]] },
        { color: BLACK, points: [[-138, 60], [-42, 60], [-42, 146], [-62, 166], [-90, 176], [-118, 166], [-138, 146]] },
        ...bothFaces([
            { color: TEAL, points: [[48, 38], [28, 43], [-22, 60], [-10, 60], [38, 46]] },
            { color: ORANGE, points: [[62, 34], [54, 36], [54, 42], [62, 40]] },
            { color: WHITE, points: [[18, 53], [2, 58], [-34, 71], [-20, 71], [14, 59]] },
            { color: ORANGE, points: [[-34, 78], [-29, 78], [-29, 112], [-34, 112]] },
            { color: TEAL, points: [[-29, 112], [-20, 116], [-20, 126], [-34, 124], [-40, 112]] },
            { color: WHITE, points: [[-22, 134], [-34, 138], [-46, 150], [-34, 150]] },
            { color: ORANGE, points: [[-22, 141], [-32, 145], [-40, 153], [-30, 152]] },
            { color: TEAL, points: [[-18, 149], [-30, 152], [-30, 168], [-44, 177], [-30, 172]] },
            { color: GREY, points: [[58, 134], [36, 140], [36, 150], [58, 158]] },
            { color: ORANGE, points: [[52, 157], [40, 158], [40, 163], [52, 166]] },
            { color: GREY, points: [[50, 78], [44, 80], [44, 92], [50, 90]] },
        ]),
        // ลูกศรเขียวท้ายชื่อรุ่น
        { color: TEAL, points: [[90, 151], [66, 158], [78, 158], [96, 152.5]] },
        { color: TEAL, points: [[90, 151], [114, 158], [102, 158], [84, 152.5]] },
    ],
    shaftText: [
        { text: "HALBERTEC 7000", color: "#1d1c22", angle: 90, from: 82, to: 141, size: 2.6 },
        { text: "SW BALANCE  |  ACC-RIF TECH", color: ORANGE, angle: -90, from: 38, to: 67, size: 1.3 },
        { text: "6.8MM HIGH-MODULUS SLIM SHAFT", color: ORANGE, angle: -90, from: 136, to: 166, size: 1.2 },
        { text: "HALBERTEC", color: TEAL, angle: -90, from: 80, to: 126, size: 3 },
    ],
    cone: "#f1eee9",
    coneDot: { color: "#1d4a4c", angle: -90 },
    tape: "#a9a49c",
    grip: "#1a1a1c",
    strings: "#dd7a2c",
};
