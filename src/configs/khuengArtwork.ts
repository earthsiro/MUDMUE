import cyberpunkFrame from "../assets/khueng/cyberpunk-frame.png";
import halbertec7000Frame from "../assets/khueng/halbertec-7000-frame.png";
import hcFrame from "../assets/khueng/hc-frame.png";
import titanFrame from "../assets/khueng/titan-frame.png";
import wovenFrame from "../assets/khueng/woven-frame.png";

/**
 * ลายบนไม้แต่ละรุ่น — ตั้งใจไม่ใส่โลโก้แบรนด์
 *
 * ลายกรอบเป็นภาพสีเรียบที่คลี่ออกมาแล้วจัดตำแหน่งตามรูปไม้จริง: แกนนอน = รอบหัวตามเข็มจากยอดหัว 0–360°,
 * แกนตั้ง = ขอบนอก → ขอบใน · ลายก้านวาดจากตัวเลขด้านล่าง
 */
export interface Decal {
    color: string;
    /** [องศารอบก้าน (0 = ด้านหน้า, 90 = ขวา, -90 = ซ้าย), mm จากโคนหัว] */
    points: [number, number][];
    /** ใส่แล้ว = ลากเป็นเส้นโค้งหนาเท่านี้ (mm) แทนการระบายพื้น */
    line?: number;
}

export interface FrameText {
    text: string;
    color: string;
    from: number;
    to: number;
    at: number;
    size: number;
    back?: boolean;
    /** กลับหัว: อ่านจากในหัวไม้ออกไป */
    flip?: boolean;
}

export interface RacketArtwork {
    frame: string;
    /** สีพื้นกรอบกับคอไม้ (และตอนที่ภาพลายยังโหลดไม่เสร็จ) */
    frameBase: string;
    /** สีพื้นผนังนอก (ลายด้านหน้าไม่พาดข้ามไป) — from/to เป็นองศาตามเข็มจากยอดหัว */
    frameWall: { color: string; from: number; to: number; /** ระยะไล่จางที่ปลาย (องศา) */ fade?: number }[];
    /** ตัวหนังสือบนกรอบ — from/to เป็นองศา, at/size เป็นสัดส่วนความกว้างกรอบ (0 = ขอบนอก), back = ด้านหลังไม้ */
    frameText: FrameText[];
    /** สีพื้นก้าน — หลายสี = ไล่สีตามระยะ mm จากโคนหัว */
    shaftBase: string | [string, number][];
    /** ด้านของก้านที่หันมาหาในมุมมอง "ก้าน" (องศา, 0 = หน้า) */
    shaftFacing: number;
    /** ช่วงที่เห็นลายสานคาร์บอน (mm) */
    shaftWeave?: [number, number];
    shaft: Decal[];
    /** ตัวหนังสือตามแนวก้าน — from/to เป็น mm จากโคนหัว, size เป็นความสูงตัวอักษร mm */
    shaftText: { text: string; color: string; angle: number; from: number; to: number; size: number }[];
    cone: string;
    /** สีแผงด้านหน้ากับหลังของ cone */
    conePanel?: string;
    coneDot?: { color: string; angle: number };
    tape: string;
    grip: string;
    /** กริปไล่สี: สีที่ท้ายด้าม */
    gripEnd?: string;
    strings: string;
    grommets?: string;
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
        { text: "HALBERTEC", color: TEAL, from: 72.8, to: 93.6, at: 0.37, size: 0.34 },
        { text: "TECHNOLOGY & HDF SHOCK ABSORPTION SYSTEM", color: ORANGE, from: 268.4, to: 285.9, at: 0.14, size: 0.14 },
        { text: "ULTRA-MODULUS GRAPHITE  |  STABILIZED LAYOUT", color: ORANGE, from: 269.6, to: 283.7, at: 0.37, size: 0.13 },
        // ด้านหลังสลับฝั่งกับด้านหน้า
        { text: "HALBERTEC", color: ORANGE, from: 266.4, to: 287.2, at: 0.37, size: 0.34, back: true },
        { text: "TECHNOLOGY & HDF SHOCK ABSORPTION SYSTEM", color: TEAL, from: 74.1, to: 91.6, at: 0.14, size: 0.14, back: true },
        { text: "ULTRA-MODULUS GRAPHITE  |  STABILIZED LAYOUT", color: TEAL, from: 76.3, to: 90.4, at: 0.37, size: 0.13, back: true },
    ],
    frameWall: [
        { color: ORANGE, from: 12, to: 159 },
        { color: TEAL, from: 203, to: 348 },
    ],
    shaftBase: WHITE,
    shaftFacing: 53,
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

/** ข้อความเดียวกันทั้งสองด้านของกรอบ */
const bothSides = (texts: FrameText[]): FrameText[] => [...texts, ...texts.map((t) => ({ ...t, back: true }))];
/** ลายด้านหน้าก้าน ทำซ้ำที่ด้านหลัง */
const repeatBehind = (decals: Decal[]): Decal[] => [
    ...decals,
    ...decals.map((d) => ({ ...d, points: d.points.map(([a, mm]): [number, number] => [a + 180, mm]) })),
];
/** เส้นริบบิ้นที่มีขอบดำ */
const ribbon = (color: string, line: number, points: [number, number][]): Decal[] => [
    { color: BLACK, line: line + 0.7, points },
    { color, line, points },
];

const HC_TEAL = "#1f8f9f";
const CORAL = "#ec4540";
const SILVER = "#d2d3d6";
/** ลายหัวลูกศรซ้อนกันท้ายก้าน ชี้ไปหาด้ามทางซ้าย */
const hcChevron = (color: string, shift: number): Decal => ({
    color,
    points: [
        [42, 203 - shift], [5, 160 - shift], [-90, 214 - shift], [-185, 160 - shift], [-222, 203 - shift],
        [-222, 199 - shift], [-185, 154 - shift], [-90, 207 - shift], [5, 154 - shift], [42, 199 - shift],
    ],
});

export const hcArt: RacketArtwork = {
    frame: hcFrame,
    frameBase: HC_TEAL,
    frameWall: [
        { color: CORAL, from: 30, to: 95 },
        { color: CORAL, from: 230, to: 331 },
    ],
    frameText: bothSides([
        { text: "ISOMETRIC", color: "#c9403c", from: -7.4, to: 7.4, at: 0.36, size: 0.34 },
        { text: "MUCELL", color: "#a92a2c", from: 252, to: 264, at: 0.36, size: 0.32, flip: true },
    ]),
    shaftBase: HC_TEAL,
    shaftFacing: -62,
    shaft: [
        { color: "#de3f22", points: [[55, 36], [0, 42], [-50, 53], [-90, 76], [-130, 53], [-180, 42], [-235, 36], [-235, 230], [55, 230]] },
        { color: WHITE, points: [[32, 46], [-20, 55], [-90, 87], [-160, 55], [-212, 46], [-206, 160], [-90, 196], [26, 160]] },
        { color: CORAL, points: [[24, 49], [-24, 58], [-90, 92], [-156, 58], [-204, 49], [-200, 156], [-90, 190], [20, 156]] },
        hcChevron("#8d7fb4", 0),
        hcChevron(WHITE, 7),
        hcChevron("#8d7fb4", 13),
        hcChevron(WHITE, 19),
    ],
    shaftText: [
        { text: "898", color: SILVER, angle: -90, from: 127, to: 159, size: 5 },
        { text: "HIGH CARBON", color: "#a92a2c", angle: -38, from: 72, to: 118, size: 1.8 },
        { text: "HIGH CARBON", color: "#a92a2c", angle: -142, from: 72, to: 118, size: 1.8 },
    ],
    cone: HC_TEAL,
    conePanel: "#de3f22",
    tape: "#ece7e0",
    grip: "#efb3b6",
    gripEnd: "#9db4dc",
    strings: "#dcd8ce",
};

const BLUE = "#2b2bb4";
const PINK = "#e2489f";
const SKY = "#2f9fd0";

export const titanArt: RacketArtwork = {
    frame: titanFrame,
    frameBase: BLACK,
    frameWall: [
        { color: BLUE, from: 54, to: 116 },
        { color: BLUE, from: 244, to: 306 },
    ],
    frameText: [],
    shaftBase: [[BLACK, 98], [BLUE, 114]],
    shaftFacing: 0,
    shaft: repeatBehind([
        ...ribbon(SILVER, 0.5, [[30, 36], [10, 47], [-22, 58], [-42, 68], [-30, 80]]),
        ...ribbon(PINK, 0.9, [[42, 33], [22, 45], [-10, 57], [-28, 65], [-10, 76]]),
        ...ribbon(SKY, 0.9, [[-12, 74], [6, 85], [-20, 96], [-26, 106]]),
        ...ribbon(PINK, 1, [[-48, 124], [-32, 144], [12, 156], [16, 166], [-24, 181], [-50, 197]]),
        ...ribbon(SKY, 1, [[24, 121], [20, 130], [-10, 137], [-16, 145], [18, 152], [40, 158]]),
        ...ribbon(SILVER, 0.6, [[34, 154], [40, 162], [8, 172], [-36, 187], [-48, 196]]),
    ]),
    shaftText: [0, 180].flatMap((angle) => [
        { text: "TITAN", color: PINK, angle, from: 83, to: 110, size: 3.4 },
        { text: "8", color: SILVER, angle, from: 114, to: 121, size: 3 },
    ]).concat({ text: "HIGH MODULUS GRAPHITE", color: "#b9bce0", angle: -90, from: 94, to: 126, size: 1.2 }),
    cone: BLUE,
    tape: "#e6dfcb",
    grip: "#e8687e",
    strings: "#d9604f",
};

const MINT = "#35b397";
const MAGENTA = "#c92f72";

/** ป้าย 1K WOVEN ข้างหัวไม้ */
const wovenBadge = (start: number): FrameText[] => [
    { text: "1K", color: MAGENTA, from: start + 9, to: start + 13.6, at: 0.34, size: 0.4, flip: true },
    { text: "WOVEN", color: BLACK, from: start + 0.5, to: start + 8.6, at: 0.32, size: 0.3, flip: true },
    { text: "1K WOVEN", color: BLACK, from: start, to: start + 8, at: 0.7, size: 0.2, flip: true },
];

export const wovenArt: RacketArtwork = {
    frame: wovenFrame,
    frameBase: MINT,
    frameWall: [{ color: "#17171a", from: -152, to: 152, fade: 10 }],
    frameText: bothSides([...wovenBadge(64), ...wovenBadge(283.6)]),
    shaftBase: [[MINT, 40], ["#17171a", 62]],
    shaftFacing: 0,
    shaftWeave: [55, 218],
    shaft: [
        { color: "#a69bd0", line: 0.7, points: [[0, 36], [0, 42]] },
        { color: MAGENTA, points: [[-22, 43], [0, 41], [22, 43], [26, 45], [0, 47], [-26, 45]] },
        { color: MAGENTA, line: 0.35, points: [[0, 69], [0, 90]] },
        { color: "#8f8a9c", line: 0.35, points: [[0, 172], [0, 214]] },
    ],
    shaftText: [
        { text: "NANO TEC", color: MAGENTA, angle: 0, from: 48, to: 69, size: 2 },
        { text: "ULTRA WOVEN", color: SILVER, angle: 0, from: 91, to: 129, size: 2.4 },
        { text: "70", color: "#8f9296", angle: 0, from: 133, to: 154, size: 4.4 },
        { text: "X", color: MAGENTA, angle: 0, from: 156, to: 168, size: 4.4 },
    ],
    cone: MINT,
    tape: "#d8cf4e",
    grip: "#f08a6c",
    strings: "#b02a35",
};

const CYAN = "#4bbfdc";
const PURPLE = "#a94fc6";
const JADE = "#3fbfa4";

export const cyberpunkArt: RacketArtwork = {
    frame: cyberpunkFrame,
    frameBase: BLACK,
    frameWall: [
        { color: WHITE, from: 70, to: 131, fade: 9 },
        { color: WHITE, from: 229, to: 290, fade: 9 },
    ],
    frameText: bothSides([{ text: "CYBERPUNK", color: "#8fb0ec", from: -9.8, to: 9.8, at: 0.3, size: 0.42 }]),
    shaftBase: [[BLACK, 138], [WHITE, 154]],
    shaftFacing: 0,
    shaft: repeatBehind([
        { color: CYAN, points: [[62, 45], [62, 57], [24, 57], [24, 53], [44, 51]] },
        { color: PURPLE, points: [[50, 57], [50, 62], [-18, 62], [-34, 59], [-18, 58], [20, 58]] },
        { color: CYAN, points: [[-14, 60], [40, 60], [40, 74], [8, 76], [-24, 80], [-24, 94], [-58, 94], [-58, 62]] },
        { color: BLACK, points: [[30, 63], [30, 72], [-4, 74], [-34, 78], [-34, 66]] },
        { color: PURPLE, points: [[50, 75], [50, 93], [-24, 98], [-24, 80], [10, 76]] },
        { color: "#d3a9e2", points: [[34, 78], [34, 91], [-6, 94], [-6, 81]] },
        { color: CYAN, line: 0.4, points: [[42, 96], [-30, 102], [-30, 106], [42, 111]] },
        { color: JADE, points: [[16, 99], [16, 107], [-18, 103]] },
        { color: PURPLE, points: [[50, 113], [50, 132], [10, 135], [-24, 134], [-24, 109]] },
        { color: "#d3a9e2", points: [[34, 116], [34, 130], [-6, 131], [-6, 113]] },
        { color: CYAN, points: [[-30, 113], [-30, 137], [40, 137], [40, 148], [-10, 147], [-58, 142], [-58, 113]] },
        { color: BLACK, line: 0.35, points: [[30, 140], [-40, 139], [-46, 116]] },
        { color: PURPLE, line: 0.45, points: [[-52, 150], [-52, 160], [48, 167], [48, 178], [-44, 187], [-44, 194]] },
        { color: JADE, line: 0.45, points: [[-34, 184], [38, 180], [58, 182]] },
        ...[162, 167, 172, 177].map((mm): Decal => ({ color: JADE, points: [[-34, mm], [28, mm + 3], [28, mm + 6], [-34, mm + 3]] })),
    ]),
    shaftText: [],
    cone: WHITE,
    tape: "#b4b6b8",
    grip: "#1a1a1c",
    strings: "#1c1c20",
    grommets: "#5d6268",
};
