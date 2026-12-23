/**
 * Types ของ MUDMUE Jim (จิ้ม) — เกมจังหวะ 4 lane
 */

export type JimDifficulty = "easy" | "normal" | "hard";

export const JIM_DIFFICULTIES: JimDifficulty[] = ["easy", "normal", "hard"];

/** จำนวน lane ที่เลือกเล่นได้ — 6 คือยากสุด */
export type JimLaneCount = 4 | 5 | 6;

export const JIM_LANE_OPTIONS: JimLaneCount[] = [4, 5, 6];

/** เพลงที่ beat-server โหลดเก็บไว้ในเครื่อง */
export interface JimTrack {
    id: string;
    title: string;
    artist: string;
    /** วินาที */
    duration: number;
    hasCover: boolean;
    sourceUrl?: string;
    addedAt: string;
    /** สถานะการแยกแทร็กกลอง/เสียงร้องบน beat-server (server รุ่นเก่าไม่ส่งมา) */
    stems?: JimStemStatus;
}

/**
 * ready = แยกเสร็จ ใช้สร้างโน้ตได้ · pending/processing = รอคิว/กำลังแยก · failed = ล้มเหลว
 * unavailable = server ไม่ได้ติดตั้ง demucs · none = ยังไม่ได้สั่ง
 */
export type JimStemStatus = "ready" | "pending" | "processing" | "failed" | "unavailable" | "none";

/** โน้ตหนึ่งตัว — มี `end` = โน้ตค้าง (hold) */
export interface JimNote {
    time: number;
    lane: number;
    end?: number;
}

export interface JimChart {
    difficulty: JimDifficulty;
    lanes: JimLaneCount;
    bpm: number;
    duration: number;
    /** เวลาของจังหวะหลัก ใช้วาดเส้นจังหวะจาง ๆ บนราง */
    beats: number[];
    /** ความเข้มของท่อน 0–1 ต่อ beat (ยาวเท่า beats) — ท่อนฮุคสูง ท่อน verse ต่ำ */
    beatEnergy: number[];
    /** beat ลำดับที่ i % 4 === ค่านี้คือต้นห้อง (เดาจากเสียง) — ไม่มี = chart เก่าที่ cache ไว้ */
    barPhase?: number;
    /** ช่วงเวลา [เริ่ม, จบ] ของแพทเทิร์นพิเศษ — ไว้ตรวจ/แสดงผล */
    patterns?: {
        /** ช่วงรัวสลับ 2 ช่อง (ฟิลกลอง หรือท่อนแน่นเมื่อไม่มีแทร็กแยก) */
        bursts: [number, number][];
        /** ย้ำช่องเดิม (ร้องโน้ตเดิมซ้ำ) */
        repeats: [number, number][];
        /** โน้ตสร้างจากแทร็กแยกกลอง/เสียงร้องหรือไม่ */
        fromStems: boolean;
    };
    /** เรียงตามเวลา (แล้วตาม lane) */
    notes: JimNote[];
}

export type JimJudgment = "perfect" | "great" | "good" | "miss";

export type JimGrade = "S" | "A" | "B" | "C" | "D";

export interface JimResult {
    score: number;
    /** 0–100 */
    accuracy: number;
    maxCombo: number;
    counts: Record<JimJudgment, number>;
    /** จำนวนครั้งที่ถูกตัดสินทั้งหมด (โน้ตค้างนับหัว+หาง = 2) */
    total: number;
    grade: JimGrade;
    fullCombo: boolean;
    allPerfect: boolean;
}

export interface JimBest {
    score: number;
    grade: JimGrade;
    accuracy: number;
    maxCombo: number;
    fullCombo: boolean;
    playedAt: string;
}

export interface JimSettings {
    /** KeyboardEvent.code ของแต่ละ lane แยกตามจำนวน lane — ใช้ code ไม่ใช่ key เพื่อให้กดได้แม้แป้นเป็นภาษาไทย */
    keyMap: Record<JimLaneCount, string[]>;
    /** จำนวน lane ที่เล่นล่าสุด */
    lanes: JimLaneCount;
    /** ความเร็วโน้ต 1–10 */
    speed: number;
    /** + = กดช้ากว่าเพลงประจำ (เลื่อนเวลาตัดสินให้ช้าลง) */
    offsetMs: number;
    /** 0–100 */
    volume: number;
    serverUrl: string;
}
