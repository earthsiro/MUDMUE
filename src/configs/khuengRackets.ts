import type { RacketArtwork } from "./khuengArtwork";
import { cyberpunkArt, halbertec7000Art, hcArt, titanArt, wovenArt } from "./khuengArtwork";

/**
 * ไม้ของ MUDMUE Khueng — โมเดล 3D ปั้นจากตัวเลขชุดนี้ (หน่วย mm)
 * เพิ่มรุ่นใหม่ = เพิ่ม object · ค่าที่ไม่ได้วัดตรง ๆ ให้ใส่ชื่อฟิลด์ไว้ใน `estimated`
 */
export interface RacketSpec {
    id: string;
    name: string;
    /** ความตึงของไม้ตอนที่วัด — ทรงด้านล่างคือทรงที่โดนเอ็นดึงแล้วที่ค่านี้ */
    strungLbs: number;
    /** ขนาดหัววัดขอบนอก */
    headLength: number;
    headWidth: number;
    /**
     * ทรงหัวเทียบกับวงรี (1 = เท่าวงรี, มากกว่า = ป่องกว่า) ระยะมุมเท่า ๆ กัน จากยอดหัวถึงโคนหัว
     * ครึ่งความกว้างที่มุม θ = headWidth/2 · sinθ · ค่านี้, ระดับ y = headLength/2 · cosθ
     */
    headShape: number[];
    /** หน้าตัดกรอบ: กว้างเมื่อมองจากด้านหน้า / หนาเมื่อมองจากด้านข้าง */
    frameWidth: number;
    frameDepth: number;
    shaftLength: number;
    shaftDiameter: number;
    coneLength: number;
    /** ด้ามไม่รวม cone */
    gripLength: number;
    mains: number;
    crosses: number;
    /** ระยะระหว่างเอ็นตั้งเส้นริมสองข้าง */
    mainSpan: number;
    /** ระดับ y ของเอ็นนอนเส้นบนสุด/ล่างสุด (0 = กลางหัว) */
    crossTop: number;
    crossBottom: number;
    art: RacketArtwork;
    estimated: (keyof RacketSpec)[];
}

export const khuengRackets: RacketSpec[] = [
    {
        // วัดจากรูปไม้จริงที่ทาบตลับเมตร (รูปเก็บในเครื่อง ไม่ได้อยู่ใน git)
        id: "halbertec-7000",
        name: "Li-Ning Halbertec 7000",
        strungLbs: 26,
        headLength: 252,
        headWidth: 196,
        headShape: [
            1.22, 1.21, 1.18, 1.09, 1.024, 0.995, 0.992, 0.993, 0.994, 0.998, 1.012, 1.02, 1.043, 1.052, 1.053, 1.045,
            1.038, 1.038, 1.038,
        ],
        frameWidth: 8,
        frameDepth: 10,
        shaftLength: 218,
        shaftDiameter: 6.8,
        coneLength: 35,
        gripLength: 170,
        mains: 22,
        crosses: 21,
        mainSpan: 167,
        crossTop: 102.5,
        crossBottom: -83.5,
        art: halbertec7000Art,
        estimated: ["frameDepth", "art"],
    },
    {
        id: "high-carbon-898",
        name: "Venson High Carbon 898",
        strungLbs: 26,
        headLength: 246,
        headWidth: 196,
        headShape: [
            1.286, 1.253, 1.142, 1.023, 0.994, 0.979, 0.97, 0.973, 0.98, 0.996,
            1.012, 1.025, 1.039, 1.042, 1.04, 1.031, 1.03, 1.03, 1.03,
        ],
        frameWidth: 8,
        frameDepth: 10,
        shaftLength: 222,
        shaftDiameter: 6.8,
        coneLength: 26,
        gripLength: 178,
        mains: 22,
        crosses: 21,
        mainSpan: 168,
        crossTop: 100.4,
        crossBottom: -83.2,
        art: hcArt,
        estimated: ["frameWidth", "frameDepth", "shaftDiameter", "mainSpan", "art"],
    },
    {
        id: "titan-8",
        name: "Venson Titan 8",
        strungLbs: 26,
        headLength: 244,
        headWidth: 193,
        headShape: [
            1.182, 1.163, 1.1, 1.051, 1.011, 0.982, 0.973, 0.975, 0.983, 0.997,
            1.01, 1.023, 1.038, 1.047, 1.05, 1.058, 1.057, 1.057, 1.057,
        ],
        frameWidth: 8,
        frameDepth: 10,
        shaftLength: 217,
        shaftDiameter: 6.6,
        coneLength: 30,
        gripLength: 181,
        mains: 22,
        crosses: 21,
        mainSpan: 165,
        crossTop: 100.6,
        crossBottom: -81.7,
        art: titanArt,
        estimated: ["frameWidth", "frameDepth", "shaftDiameter", "mainSpan", "art"],
    },
    {
        id: "ultra-woven-70x",
        name: "Venson Ultra Woven 70X",
        strungLbs: 26,
        headLength: 249,
        headWidth: 196,
        headShape: [
            1.225, 1.202, 1.126, 1.059, 1.003, 0.968, 0.955, 0.953, 0.961, 0.998,
            1.006, 1.009, 1.026, 1.039, 1.044, 1.042, 1.007, 1.007, 1.007,
        ],
        frameWidth: 8,
        frameDepth: 10,
        shaftLength: 217,
        shaftDiameter: 7,
        coneLength: 28,
        gripLength: 178,
        mains: 22,
        crosses: 21,
        mainSpan: 166,
        crossTop: 99.1,
        crossBottom: -86.6,
        art: wovenArt,
        estimated: ["frameWidth", "frameDepth", "shaftDiameter", "mainSpan", "art"],
    },
    {
        id: "cyberpunk",
        name: "Alpsport Cyberpunk",
        strungLbs: 25,
        headLength: 248,
        headWidth: 194,
        headShape: [
            1.311, 1.281, 1.179, 1.1, 1.044, 1.018, 1.008, 1.006, 1.002, 0.997,
            1.011, 1.029, 1.043, 1.061, 1.08, 1.089, 1.065, 1.065, 1.065,
        ],
        frameWidth: 8,
        frameDepth: 10,
        shaftLength: 204,
        shaftDiameter: 7,
        coneLength: 44,
        gripLength: 176,
        mains: 22,
        crosses: 22,
        mainSpan: 166,
        crossTop: 97.5,
        crossBottom: -96.2,
        art: cyberpunkArt,
        estimated: ["frameWidth", "frameDepth", "shaftDiameter", "mainSpan", "art"],
    },
];
