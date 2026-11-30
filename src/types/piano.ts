/**
 * Types ของโหมดฝึกเปียโนใน MUDMUE Jim
 */

export type PianoHand = "left" | "right";

export interface PianoNote {
    midi: number;
    start: number;
    end: number;
    velocity: number;
    hand: PianoHand;
}

export interface PianoSong {
    id: string;
    title: string;
    notes: PianoNote[];
    duration: number;
    bpm: number;
    /** เวลาเริ่มของแต่ละห้อง (วินาที) */
    bars: number[];
}

/** รอกด = เพลงหยุดรอจนกดถูก · ตามจังหวะ = เพลงเดินต่อ พลาดก็ไปต่อ */
export type PianoMode = "wait" | "realtime";

export type PianoHands = "both" | "right" | "left";

export interface PianoSettings {
    mode: PianoMode;
    hands: PianoHands;
    /** ความเร็วเพลง 0.25–1.5 */
    speed: number;
    /** ย้ายโน้ตทั้งหมดให้อยู่ใน 25 คีย์ (2 octave) */
    fit25: boolean;
    /** กด octave ไหนก็ได้ ขอแค่ตัวโน้ตถูก (เหมาะกับคีย์บอร์ด 25 คีย์) */
    anyOctave: boolean;
    showNames: boolean;
    /** เล่นเสียงโน้ตของมือที่ไม่ได้ฝึกให้ฟังด้วย */
    playOtherHand: boolean;
    /** 0–100 */
    volume: number;
}

/** ไฟล์ .mid ที่เก็บไว้ในเครื่อง (IndexedDB) */
export interface StoredMidi {
    id: string;
    title: string;
    fileName: string;
    addedAt: string;
    bytes: ArrayBuffer;
}
