/**
 * ลายบนไม้แต่ละรุ่น — วาดลง texture ตอนเปิดหน้า ไม่ใช้ไฟล์ภาพ
 * ใส่แค่แถบสีกับชื่อรุ่น ตั้งใจไม่ใส่โลโก้แบรนด์
 */
export interface Decal {
    color: string;
    /**
     * บนกรอบ: [องศาตามเข็มจากยอดหัว, 0 = ขอบนอก … 1 = ขอบใน]
     * บนก้าน: [องศารอบก้าน (0 = ด้านหน้า, 90 = ด้านขวา), mm จากโคนหัว]
     */
    points: [number, number][];
}

export interface RacketArtwork {
    frameBase: string;
    frame: Decal[];
    frameText: { text: string; color: string; from: number; to: number }[];
    shaftBase: string;
    shaft: Decal[];
    cone: string;
    coneDot?: string;
    tape: string;
    grip: string;
    strings: string;
}

const TEAL = "#1b8a7c";
const ORANGE = "#f2561a";
const WHITE = "#ebe8e2";
const BLACK = "#121114";

export const halbertec7000Art: RacketArtwork = {
    frameBase: BLACK,
    frame: [
        // ฝั่งขวา (ส้ม)
        { color: ORANGE, points: [[12, 0], [161, 0], [152, 1], [22, 1]] },
        { color: BLACK, points: [[26.5, 0], [29.5, 0], [36.5, 0.9], [34, 1]] },
        { color: WHITE, points: [[30.5, 0.12], [36, 0.12], [37, 0.55], [33.5, 0.55]] },
        { color: BLACK, points: [[37, 0], [43, 0], [42.5, 0.16], [38, 0.2]] },
        { color: WHITE, points: [[45, 0.3], [47.5, 0.25], [54, 0.85], [51, 0.95]] },
        { color: WHITE, points: [[50, 0.18], [54, 0.14], [56.5, 0.5], [54.5, 0.62], [53, 0.3]] },
        { color: WHITE, points: [[101.5, 0.78], [112, 0.05], [114, 0.05], [103, 0.92]] },
        { color: WHITE, points: [[106, 0.95], [110, 0.35], [118, 0.08], [118.5, 0.22], [114, 0.7], [118, 1], [107, 1]] },
        { color: TEAL, points: [[114.7, 0.7], [118.5, 0.27], [118.8, 0.5], [115.8, 0.78]] },
        { color: BLACK, points: [[125, 1], [127.5, 1], [132.5, 0], [130, 0]] },
        { color: BLACK, points: [[138, 1], [141.5, 1], [149, 0], [145, 0]] },
        { color: TEAL, points: [[144.6, 0.7], [147, 0.25], [147.6, 0.6], [145.8, 0.82]] },
        // ฝั่งซ้าย (เขียว)
        { color: TEAL, points: [[199, 0], [348, 0], [339, 1], [208, 1]] },
        { color: ORANGE, points: [[211.5, 0.12], [214, 0.25], [218.5, 1], [216.5, 1]] },
        { color: BLACK, points: [[214.5, 0], [217, 0], [223.5, 0.92], [221.5, 1]] },
        { color: BLACK, points: [[226, 0], [231, 0], [239, 0.76], [233, 0.82]] },
        { color: ORANGE, points: [[240.5, 0], [244.5, 0], [243.8, 0.26], [242, 0.22]] },
        { color: WHITE, points: [[238.6, 0.35], [243, 0.62], [243, 0.8], [241.5, 0.76]] },
        { color: WHITE, points: [[246.5, 0.08], [249.5, 0.14], [259, 0.95], [247, 1]] },
        { color: WHITE, points: [[250.5, 0.12], [253, 0.17], [259, 0.76], [256.8, 0.82]] },
        { color: WHITE, points: [[304, 0.55], [307, 0.1], [310.5, 0.14], [307.5, 0.32], [306.5, 0.62]] },
        { color: WHITE, points: [[305.5, 0.84], [309, 0.72], [315.5, 0.08], [317, 0.22], [310, 0.95]] },
        { color: BLACK, points: [[317.5, 0], [323.5, 0.05], [322, 0.24], [319, 0.3]] },
        { color: WHITE, points: [[324, 0.44], [326.5, 0.08], [331, 0.08], [329.5, 0.46]] },
        { color: BLACK, points: [[324.5, 0.92], [330.5, 0.5], [330.5, 0.7], [326.5, 1]] },
        { color: BLACK, points: [[330.5, 0.14], [334.5, 0], [331.5, 0.32]] },
        // ข้าวหลามตัดคู่ที่ยอดหัว
        { color: WHITE, points: [[1, 0.28], [2, 0.18], [3, 0.28], [2, 0.38]] },
        { color: WHITE, points: [[357, 0.28], [358, 0.18], [359, 0.28], [358, 0.38]] },
    ],
    frameText: [
        { text: "HALBERTEC", color: "#6d5a4c", from: 64, to: 88 },
        { text: "HALBERTEC", color: "#d08a68", from: 270, to: 293 },
    ],
    shaftBase: WHITE,
    shaft: [
        { color: BLACK, points: [[-180, -5], [180, -5], [180, 62], [90, 78], [-30, 54], [-90, 50], [-180, 62]] },
        { color: ORANGE, points: [[-75, 32], [-60, 32], [-50, 46], [-65, 46]] },
        { color: TEAL, points: [[-90, 42], [80, 66], [80, 76], [-90, 50]] },
        // แถบทรงกริชด้านขวา ปลายแหลมลงหาด้าม
        { color: ORANGE, points: [[22, 60], [40, 60], [48, 160], [40, 150]] },
        { color: TEAL, points: [[35, 60], [145, 60], [145, 168], [90, 188], [35, 168]] },
        { color: BLACK, points: [[55, 60], [125, 60], [125, 160], [90, 174], [55, 160]] },
    ],
    cone: "#f1eee9",
    coneDot: "#1d4a4c",
    tape: "#a9a49c",
    grip: "#1a1a1c",
    strings: "#dd7a2c",
};
