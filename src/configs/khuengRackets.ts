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
    colors: {
        left: string;
        right: string;
        /** สียอดหัวกับโคนหัว และครึ่งความกว้างที่สีนี้กินพื้นที่ */
        cap: string;
        capTop: number;
        capBottom: number;
        shaftTop: string;
        shaftBottom: string;
        cone: string;
        grip: string;
        strings: string;
    };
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
        colors: {
            left: "#1f8c80",
            right: "#f4611e",
            cap: "#17151a",
            capTop: 27,
            capBottom: 41,
            shaftTop: "#1c1b20",
            shaftBottom: "#ece9e4",
            cone: "#f1eee9",
            grip: "#1b1b1e",
            strings: "#d9772f",
        },
        estimated: ["frameDepth", "colors"],
    },
];
