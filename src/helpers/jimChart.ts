import { JimChart, JimDifficulty, JimLaneCount, JimNote } from "../types/jim";

import { CHROMA_BINS, JimAnalysis, JimStemFeatures } from "./jimAnalysis";

/**
 * สร้าง chart (ชุดโน้ต) จากผลวิเคราะห์เพลง
 *
 * หลักคิด: โน้ตต้อง "อยู่บนจังหวะ" เสมอ — ไม่วางตาม onset ดิบ ๆ แต่สร้าง grid จาก beat
 * (แบ่งย่อยตามความยาก) แล้วเลือกเฉพาะจุดบน grid ที่มีเสียงจริงดังพอ จึงเล่นแล้วรู้สึกตามเพลง
 *
 * - วัด "ความเข้มของท่อน" 2 แบบ แล้วใช้ตัวที่สูงกว่า:
 *   · ความดัง (ท่อนฮุค/ดนตรีเต็ม) — ความดังเฉลี่ย + onset รอบ ๆ 2 ห้อง
 *   · ความรัว (ท่อนร้องรัว/แร็ป) — นับจุดเริ่มเสียงในย่านกลาง (ย่านเสียงร้อง) ต่อ beat
 *   แล้วแบ่งโควตาโน้ตทีละห้อง: ทุกห้องที่มีเสียงได้โน้ตแน่นอน ห้องที่เข้ม/รัวได้โควตามากกว่า
 *   (ราว 3.3 เท่าของท่อนเบา) และ Normal ยอมให้โน้ตซอยถี่เฉพาะช่วงที่รัว
 * - lane เลือกจากย่านเสียง: กลอง/เบสไปทางซ้าย, ไฮแฮต/เสียงแหลมไปทางขวา
 *   ถ่วงด้วยการกระจายไม่ให้ lane ไหนถูกใช้ถี่เกิน และห้ามกด lane เดิมซ้ำเร็ว ๆ
 * - แพทเทิร์นให้เพลงมีเอกลักษณ์ (ดู "Patterns"):
 *   · ช่วงรัว (burst) — ท่อนที่ดนตรีแน่น ท้ายทุก 2 ห้องกลายเป็นโน้ตรัวสลับ 2 ช่อง แบบฟิลกลองส่งเข้าห้องใหม่
 *   · ย้ำ (jack) — เสียงเดิมดังซ้ำห่างเท่า ๆ กัน (ร้องย้ำคำ, กลองกระทุ้ง) → กดช่องเดิมซ้ำ
 *   · เสียงแบบเดิม → ช่องเดิม — ท่อนที่กลับมาซ้ำจึงได้ท่าคล้ายเดิม จำได้ว่า "ท่อนนี้กดแบบนี้"
 *   ถ้ามีแทร็กแยกจาก beat-server (a.drums / a.vocals) จะใช้แทร็กนั้นตัดสินแทนการเดาจากเพลงผสม:
 *   · ช่วงรัวเกิดเฉพาะตอนที่ "กลอง" ตีหนักถี่ต่อเนื่อง (ฟิล) — เพลงที่รัวเพราะเสียงร้อง/กีตาร์จะไม่โดน
 *   · ย้ำเกิดเมื่อ "เสียงร้อง" ร้องโน้ตเดิมซ้ำ ๆ (chroma เหมือนกัน) — เช่นฮุคที่ร้องคำเดิมย้ำ
 * - เสียงที่ลากยาวและมีที่ว่างหลังจากนั้น → กลายเป็นโน้ตค้าง
 * - beat ที่หนักมากใน normal/hard → โน้ตคู่
 * - ใช้ PRNG ที่ seed จาก id เพลง + ความยาก → เพลงเดิมได้ chart เดิมทุกครั้ง
 */

interface DifficultyConfig {
    /** แบ่ง beat ย่อยกี่ส่วน (1 = ตัวดำ, 2 = เขบ็ต 1 ชั้น, 4 = 2 ชั้น) */
    subdiv: 1 | 2 | 4;
    /** โน้ตต่อวินาทีเป้าหมาย (ช่วงที่มีเสียง) */
    nps: number;
    /** ระยะห่างขั้นต่ำระหว่างโน้ต (วินาที) — ใช้ในท่อนเข้มสุด ท่อนเบาห่างขึ้นถึง 1.6 เท่า */
    minGap: number;
    /** สัดส่วนของ beat ในท่อนเข้มที่กลายเป็นโน้ตคู่ */
    chordRate: number;
    /** ต้องมีช่องว่างหลังโน้ตอย่างน้อยเท่านี้ถึงจะเป็นโน้ตค้างได้ */
    holdMinGap: number;
    /** น้ำหนักของจุดบน grid: [บน beat, ครึ่ง beat, เศษเสี้ยว] */
    levelWeight: [number, number, number];
    /** จุดเศษเสี้ยว beat (เขบ็ต 2 ชั้น) ใช้ได้เมื่อไหร่ */
    sixteenths: "always" | "busy" | "never";
}

export const DIFFICULTY_CONFIG: Record<JimDifficulty, DifficultyConfig> = {
    easy: {
        subdiv: 2,
        nps: 1.1,
        minGap: 0.26,
        chordRate: 0,
        holdMinGap: 1.3,
        levelWeight: [1, 0.55, 0],
        sixteenths: "never",
    },
    normal: {
        subdiv: 4,
        nps: 2.1,
        minGap: 0.115,
        chordRate: 0.08,
        holdMinGap: 1.0,
        levelWeight: [1, 0.85, 0.65],
        sixteenths: "busy",
    },
    hard: {
        subdiv: 4,
        nps: 3.6,
        minGap: 0.085,
        chordRate: 0.16,
        holdMinGap: 0.85,
        levelWeight: [1, 0.9, 0.72],
        sixteenths: "always",
    },
};

/** จำนวน beat ต่อห้อง — เพลงป๊อป/ร็อกเกือบทั้งหมดเป็น 4/4 */
export const BEATS_PER_BAR = 4;

/** ต่ำกว่านี้ถือว่าเงียบ/แค่ noise ไม่วางโน้ต */
const STRENGTH_FLOOR = 0.15;
/** ท่อนร้อง/ท่อนเบามักมีเสียงกระแทกอ่อน — ยอมรับได้ถ้าเด่นในท่อนของตัวเอง */
const SOFT_FLOOR = 0.06;
const SOFT_RELATIVE = 0.45;
/** แบ่งโควตาโน้ตทีละกี่ beat (4 = 1 ห้องของเพลง 4/4) — ช่วงสั้นทำให้โน้ตไม่ไปกระจุกที่เดียว */
const SEGMENT_BEATS = 4;
/** สัดส่วนความถี่ของโน้ต: ท่อนเบาสุด ↔ ท่อนเข้มสุด (ก่อนปรับให้รวมเท่าเป้าหมาย) */
const DENSITY_LOW = 0.6;
const DENSITY_HIGH = 2.0;
/** โควตาเพิ่มสำหรับช่วงที่รัวมาก (บวกเพิ่มจากความเข้ม) — ช่วงรัวสุดได้ถึง 2.8 เท่าของท่อนเบา+นิ่ง */
const BUSY_BONUS = 0.8;
/** ความรัวตั้งแต่เท่านี้ Normal ถึงจะวางโน้ตซอยถี่ได้ */
const BUSY_FOR_SIXTEENTHS = 0.55;
/** ความรัวเกลี่ยแค่ ±2 beat — ท่อนร้องรัวมักสั้นกว่าท่อนฮุค */
const BUSY_SMOOTH_BEATS = 2;
const MAX_HOLD = 2.5;
const MIN_HOLD = 0.4;
const LOCAL_WINDOW = 3;
const BLOCK = 0.5;
/** ความเข้มของท่อนเฉลี่ยรอบ ๆ beat ละ ±4 beat (~2 ห้อง) */
const ENERGY_SMOOTH_BEATS = 4;

/* ------------------------------------------------------------------ */
/* Seeded PRNG                                                        */
/* ------------------------------------------------------------------ */

export const hashSeed = (text: string): number => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
};

export const mulberry32 = (seed: number) => {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

/* ------------------------------------------------------------------ */
/* Grid                                                               */
/* ------------------------------------------------------------------ */

interface GridPoint {
    time: number;
    /** beat ที่จุดนี้อยู่ */
    beat: number;
    /** ความดังเทียบท่อนรอบ ๆ ตัวเอง (0–1) */
    relative: number;
    /** ความเข้มของท่อน (ความดัง) 0–1 */
    energy: number;
    /** ความรัว (จำนวนจุดเริ่มเสียงย่านกลาง) 0–1 */
    busy: number;
    /** max(energy, busy) — ใช้ตัดสินความถี่ของโน้ต */
    intensity: number;
    /** 0 = บน beat, 1 = ครึ่ง beat, 2 = เศษเสี้ยว */
    level: 0 | 1 | 2;
    strength: number;
    /** 0 = เสียงต่ำล้วน … 1 = เสียงสูงล้วน */
    pitch: number;
    /** สัดส่วนพลังงาน ต่ำ/กลาง/สูง (รวม = 1) — ใช้เทียบว่าเป็น "เสียงเดิม" ไหม */
    timbre: [number, number, number];
    score: number;
    /** เป็นส่วนหนึ่งของช่วงรัวลำดับที่เท่านี้ */
    burst?: number;
    /** เป็นส่วนหนึ่งของการย้ำ (ร้องโน้ตเดิมซ้ำ) ลำดับที่เท่านี้ — ทั้งกลุ่มอยู่ช่องเดียวกัน */
    jack?: number;
}

interface GridSlot {
    time: number;
    level: 0 | 1 | 2;
    beat: number;
}

const buildGrid = (beats: number[], subdiv: number, duration: number): GridSlot[] => {
    const points: GridSlot[] = [];
    for (let i = 0; i < beats.length; i++) {
        const b = beats[i];
        const next = i + 1 < beats.length ? beats[i + 1] : b + (b - (beats[i - 1] ?? b - 0.5));
        const step = (next - b) / subdiv;
        for (let k = 0; k < subdiv; k++) {
            const time = b + k * step;
            if (time < 0 || time > duration - 0.15) continue;
            const level: 0 | 1 | 2 = k === 0 ? 0 : subdiv === 4 && k % 2 === 1 ? 2 : 1;
            points.push({ time, level, beat: i });
        }
    }
    return points;
};

const meanOf = (arr: Float32Array, frameSec: number, from: number, to: number): number => {
    const f0 = Math.max(0, Math.round(from / frameSec));
    const f1 = Math.min(arr.length - 1, Math.round(to / frameSec));
    if (f1 < f0) return 0;
    let sum = 0;
    for (let f = f0; f <= f1; f++) sum += arr[f];
    return sum / (f1 - f0 + 1);
};

const percentileOf = (values: number[], p: number): number => {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((x, y) => x - y);
    return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))))];
};

/**
 * ความเข้มของท่อนต่อ beat (0–1)
 *
 * ใช้ทั้งความดัง (rms) และความถี่ของเสียงกระแทก (onset) เพราะท่อนฮุคมักทั้งดังขึ้น
 * และมีเครื่องดนตรีเข้ามาเยอะขึ้น แล้วเกลี่ย ±2 ห้องให้เปลี่ยนตามท่อน ไม่ใช่ตามโน้ตแต่ละตัว
 * ปรับช่วงด้วย percentile 15–92 ของเพลงนั้นเอง → ทุกเพลงมีท่อนที่ "เข้มสุด" เสมอ
 */
export const computeBeatEnergy = (a: JimAnalysis): number[] => {
    const beats = a.beats;
    if (beats.length === 0) return [];
    const rms: number[] = [];
    const onset: number[] = [];
    for (let i = 0; i < beats.length; i++) {
        const end = i + 1 < beats.length ? beats[i + 1] : beats[i] + 60 / a.bpm;
        rms.push(meanOf(a.rms, a.frameSec, beats[i], end));
        onset.push(meanOf(a.onset, a.frameSec, beats[i], end));
    }
    const norm = (arr: number[]) => {
        const hi = percentileOf(arr, 95) || 1;
        return arr.map((v) => v / hi);
    };
    const r = norm(rms);
    const o = norm(onset);
    const raw = r.map((v, i) => 0.55 * v + 0.45 * o[i]);

    return smoothAndNormalize(raw, ENERGY_SMOOTH_BEATS);
};

const smoothAndNormalize = (raw: number[], reach: number): number[] => {
    const smooth = raw.map((_, i) => {
        let sum = 0;
        let n = 0;
        for (let j = Math.max(0, i - reach); j <= Math.min(raw.length - 1, i + reach); j++) {
            sum += raw[j];
            n++;
        }
        return sum / n;
    });
    const lo = percentileOf(smooth, 15);
    const hi = percentileOf(smooth, 92);
    const span = hi - lo;
    return smooth.map((v) => (span > 1e-6 ? Math.max(0, Math.min(1, (v - lo) / span)) : 0.5));
};

/**
 * ความรัวต่อ beat (0–1) — จำนวนจุดที่เสียงย่านกลาง (200 Hz–2 kHz ≈ ย่านเสียงร้อง) เริ่มขึ้นใหม่ต่อวินาที
 *
 * ท่อนร้องรัว ๆ หรือแร็ปอาจไม่ได้ดังกว่าท่อนอื่น แต่มีพยางค์ถี่ → ควรได้โน้ตถี่
 * จุดเริ่มเสียง = ยอดของ mid flux ที่สูงกว่ารอบข้าง ±3 เฟรม และสูงกว่าค่าเฉลี่ยแถวนั้นชัดเจน
 */
/**
 * จุดเริ่มเสียง (วินาที) จาก envelope: ยอดที่สูงกว่ารอบข้าง ±3 เฟรม, สูงกว่า floor
 * และสูงกว่าค่าเฉลี่ยแถวนั้น (±0.25 วิ) ชัดเจน
 */
export const findOnsetPeaks = (env: Float32Array, frameSec: number, floor = 0.25): number[] => {
    const n = env.length;
    const avgReach = Math.max(1, Math.round(0.25 / frameSec));
    // ค่าเฉลี่ยเคลื่อนที่ด้วย prefix sum
    const prefix = new Float64Array(n + 1);
    for (let f = 0; f < n; f++) prefix[f + 1] = prefix[f] + env[f];
    const peaks: number[] = [];
    for (let f = 3; f < n - 3; f++) {
        const v = env[f];
        if (v < floor) continue;
        let isPeak = true;
        for (let k = 1; k <= 3 && isPeak; k++) if (env[f - k] > v || env[f + k] >= v) isPeak = false;
        if (!isPeak) continue;
        const lo = Math.max(0, f - avgReach);
        const hi = Math.min(n, f + avgReach + 1);
        const mean = (prefix[hi] - prefix[lo]) / (hi - lo);
        if (v > mean * 1.3) peaks.push(f * frameSec);
    }
    return peaks;
};

export const computeBeatBusy = (a: JimAnalysis): number[] => {
    const beats = a.beats;
    if (beats.length === 0) return [];
    const peaks = findOnsetPeaks(a.mid, a.frameSec);

    const raw: number[] = [];
    let pi = 0;
    for (let i = 0; i < beats.length; i++) {
        const end = i + 1 < beats.length ? beats[i + 1] : beats[i] + 60 / a.bpm;
        let count = 0;
        while (pi < peaks.length && peaks[pi] < beats[i]) pi++;
        let j = pi;
        while (j < peaks.length && peaks[j] < end) {
            count++;
            j++;
        }
        raw.push(count / Math.max(1e-3, end - beats[i]));
    }
    return smoothAndNormalize(raw, BUSY_SMOOTH_BEATS);
};

const blockMaxima = (a: JimAnalysis): Float32Array => {
    const perBlock = Math.max(1, Math.round(BLOCK / a.frameSec));
    const out = new Float32Array(Math.ceil(a.onset.length / perBlock));
    for (let f = 0; f < a.onset.length; f++) {
        const b = Math.floor(f / perBlock);
        if (a.onset[f] > out[b]) out[b] = a.onset[f];
    }
    return out;
};

const scorePoints = (
    a: JimAnalysis,
    grid: GridSlot[],
    energy: number[],
    busyByBeat: number[],
    cfg: DifficultyConfig,
    subdivStep: number
): GridPoint[] => {
    const blocks = blockMaxima(a);
    const blockSec = Math.max(1, Math.round(BLOCK / a.frameSec)) * a.frameSec;
    const reach = Math.ceil(LOCAL_WINDOW / blockSec);
    const tol = Math.min(0.04, subdivStep * 0.35);
    const tolFrames = Math.max(1, Math.round(tol / a.frameSec));
    const n = a.onset.length;

    return grid.map(({ time, level, beat }) => {
        const center = Math.round(time / a.frameSec);
        let strength = 0;
        let at = center;
        for (let f = Math.max(0, center - tolFrames); f <= Math.min(n - 1, center + tolFrames); f++) {
            if (a.onset[f] > strength) {
                strength = a.onset[f];
                at = f;
            }
        }
        const l = a.low[at] ?? 0;
        const m = a.mid[at] ?? 0;
        const h = a.high[at] ?? 0;
        const total = l + m + h + 1e-9;
        const pitch = (m * 0.5 + h) / total;
        const timbre: [number, number, number] = [l / total, m / total, h / total];

        const b = Math.floor(time / blockSec);
        let localMax = 0;
        for (let i = Math.max(0, b - reach); i <= Math.min(blocks.length - 1, b + reach); i++) {
            if (blocks[i] > localMax) localMax = blocks[i];
        }
        // คะแนนใช้เทียบกัน "ภายในช่วงเดียวกัน" เท่านั้น (ดู selectNotes) — ความเข้มของท่อน
        // ไปมีผลที่โควตาของช่วง ไม่ได้คูณที่นี่ ไม่งั้นท่อนเบาจะแพ้ท่อนฮุคจนไม่เหลือโน้ต
        const relative = localMax > 0 ? strength / localMax : 0;
        const score = cfg.levelWeight[level] * (0.5 * Math.min(strength, 2) + 0.5 * relative);
        const e = energy[beat] ?? 0.5;
        // ความรัวนับเต็ม ไม่ว่าจะมาจากเสียงร้องหรือเครื่องดนตรี และไม่ว่าช่วงนั้นจะเบาแค่ไหน
        // (ผู้เล่นทดสอบกับ "เสี้ยววินาที": อินโทรที่กีตาร์ดีดรัวควรได้โน้ตรัวด้วย)
        const busy = busyByBeat[beat] ?? 0;
        return {
            time,
            beat,
            level,
            strength,
            relative,
            pitch,
            timbre,
            score,
            energy: e,
            busy,
            intensity: Math.max(e, busy),
        };
    });
};

/* ------------------------------------------------------------------ */
/* Selection                                                          */
/* ------------------------------------------------------------------ */

const lowerBound = (arr: number[], t: number): number => {
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (arr[mid] < t) lo = mid + 1;
        else hi = mid;
    }
    return lo;
};

/** ระยะห่างขั้นต่ำตามความเข้ม/ความรัว: ห้องที่เข้มสุด = minGap, ท่อนเบาสุด = 1.7 เท่า */
const gapFor = (cfg: DifficultyConfig, intensity: number) => cfg.minGap * (1 + 0.7 * (1 - intensity));

const levelAllowed = (cfg: DifficultyConfig, p: GridPoint): boolean => {
    if (cfg.levelWeight[p.level] <= 0) return false;
    if (p.level < 2) return true;
    if (cfg.sixteenths === "always") return true;
    return cfg.sixteenths === "busy" && (p.busy >= BUSY_FOR_SIXTEENTHS || p.energy >= 0.85);
};

/** ใส่ t ลงใน array ที่เรียงแล้ว ถ้าไม่มีตัวไหนอยู่ใกล้กว่า gap */
const insertIfFree = (sorted: number[], t: number, gap: number): boolean => {
    const i = lowerBound(sorted, t);
    if (i < sorted.length && sorted[i] - t < gap - 1e-9) return false;
    if (i > 0 && t - sorted[i - 1] < gap - 1e-9) return false;
    sorted.splice(i, 0, t);
    return true;
};

const isCandidate = (p: GridPoint): boolean =>
    p.strength >= STRENGTH_FLOOR || (p.strength >= SOFT_FLOOR && p.relative >= SOFT_RELATIVE);

/**
 * เลือกโน้ตทีละช่วง (1 ห้อง)
 *
 * 1. ช่วงที่มีเสียงทุกช่วงได้โควตา = nps × ความยาวช่วงที่มีเสียง × ความถี่ตามความเข้ม/ความรัว
 *    (ท่อนเบา 0.6 เท่า ↔ ห้องที่เข้มหรือรัวสุด 2.0 เท่า) แล้วปรับรวมให้เท่าเป้าหมายของทั้งเพลง
 * 2. ในแต่ละช่วงเลือกจุดคะแนนสูงสุดจนครบโควตา โดยรักษาระยะห่างขั้นต่ำ
 * → ท่อนร้องธรรมดายังมีโน้ตครบ แต่ท่อนฮุคได้มากกว่าชัดเจน
 */
/** ตัวคูณความถี่ของช่วง: ตามความเข้ม (ดัง/รัว) + โบนัสถ้ารัวมาก */
const densityOf = (seg: { energy: number; busy: number }): number =>
    DENSITY_LOW + (DENSITY_HIGH - DENSITY_LOW) * seg.energy + BUSY_BONUS * seg.busy ** 2;

const selectNotes = (points: GridPoint[], beats: number[], cfg: DifficultyConfig): GridPoint[] => {
    interface Segment {
        points: GridPoint[];
        active: number;
        energy: number;
        busy: number;
        quota: number;
    }
    const segs = new Map<number, Segment>();
    for (const p of points) {
        const key = Math.floor(p.beat / SEGMENT_BEATS);
        if (!segs.has(key)) segs.set(key, { points: [], active: 0, energy: 0, busy: 0, quota: 0 });
        segs.get(key)!.points.push(p);
    }

    let totalActive = 0;
    let weighted = 0;
    for (const [key, seg] of segs) {
        let eSum = 0;
        let bSum = 0;
        let eCount = 0;
        for (let b = key * SEGMENT_BEATS; b < Math.min(beats.length - 1, (key + 1) * SEGMENT_BEATS); b++) {
            const hasSound = seg.points.some((p) => p.beat === b && isCandidate(p));
            if (hasSound) seg.active += beats[b + 1] - beats[b];
            const first = seg.points.find((p) => p.beat === b);
            eSum += first?.intensity ?? 0;
            bSum += first?.busy ?? 0;
            eCount++;
        }
        seg.energy = eCount > 0 ? eSum / eCount : 0;
        seg.busy = eCount > 0 ? bSum / eCount : 0;
        totalActive += seg.active;
        weighted += seg.active * densityOf(seg);
    }
    const target = cfg.nps * totalActive;
    const scale = weighted > 0 ? target / weighted : 0;

    const taken: number[] = [];
    const chosen: GridPoint[] = [];
    let carry = 0;
    for (const key of [...segs.keys()].sort((x, y) => x - y)) {
        const seg = segs.get(key)!;
        const exact = seg.active * densityOf(seg) * scale + carry;
        let quota = Math.round(exact);
        carry = exact - quota;
        // ห้องที่มีเสียงต้องได้อย่างน้อย 1 โน้ต — กันท่อนเบาเงียบหายเมื่อท่อนรัว/ฮุคดึงโควตาไปเยอะ
        if (quota < 1 && seg.active > 0) {
            carry += quota - 1;
            quota = 1;
        }
        const ranked = seg.points
            .filter((p) => isCandidate(p) && levelAllowed(cfg, p))
            .sort((x, y) => y.score - x.score);
        for (const p of ranked) {
            if (quota <= 0) break;
            if (insertIfFree(taken, p.time, gapFor(cfg, p.intensity))) {
                chosen.push(p);
                quota--;
            }
        }
        // โควตาที่ใช้ไม่หมด (ช่วงนี้มีเสียงให้วางไม่พอ) ไม่ยกไปให้ช่วงอื่น — จะได้ไม่ไปอัดท่อนถัดไป
    }
    return chosen.sort((x, y) => x.time - y.time);
};

/* ------------------------------------------------------------------ */
/* Patterns                                                           */
/* ------------------------------------------------------------------ */

/** ช่วงรัว: ท่อนที่ความรัวเฉลี่ยตั้งแต่เท่านี้ */
const BURST_BUSY = 0.6;
/** ช่วงรัวลงท้ายทุกกี่ beat (8 = ทุก 2 ห้อง) และยาวกี่ beat */
const BURST_EVERY_BEATS = 8;
const BURST_BEATS = 2;
/** จุดบน grid ในช่วงนั้นต้องมีเสียงจริงอย่างน้อยเท่านี้ ไม่งั้นไม่ใช่ช่วงรัว */
const BURST_FILL = 0.75;
/** ย้ำ: เสียงต้องคล้ายกัน (ระยะห่างของสัดส่วนย่านเสียง) และห่างเท่า ๆ กัน */
const JACK_TIMBRE = 0.2;
const JACK_EVEN = 0.12;
/** ย้ำช่องเดิมได้เมื่อโน้ตห่างกันอย่างน้อยเท่านี้ (เร็วกว่านี้นิ้วเดียวกดไม่ทัน) */
const JACK_MIN_GAP = 0.26;
const JACK_MAX = 4;
/** เสียงแบบเดิมกลับมาภายในกี่วินาที ถึงจะดึงไปช่องเดิม */
const TIMBRE_MEMORY_SEC = 20;
/** แรงดึงไปช่องเดิม — ต้องน้อยกว่าแรงกระจาย ไม่งั้นเพลงที่มีเสียงไม่กี่แบบจะใช้แค่ไม่กี่ช่อง */
const TIMBRE_MEMORY_PULL = 0.4;

const timbreDistance = (x: GridPoint, y: GridPoint): number =>
    Math.abs(x.timbre[0] - y.timbre[0]) + Math.abs(x.timbre[1] - y.timbre[1]) + Math.abs(x.timbre[2] - y.timbre[2]);

/**
 * เดาว่า beat ตัวไหนเป็นต้นห้องจากตัวเสียง: ต้นห้องมักมีกลองกระเดื่อง + ฉาบ (เสียงกระแทกหนักที่สุดของห้อง)
 * คืน 0..3 = beat ลำดับที่ i % 4 === ค่านี้
 */
export const estimateDownbeatPhase = (a: JimAnalysis): number => {
    const score = new Array(BEATS_PER_BAR).fill(0);
    a.beats.forEach((b, i) => {
        const f = Math.round(b / a.frameSec);
        let peak = 0;
        for (let k = f - 2; k <= f + 2; k++) peak = Math.max(peak, (a.onset[k] ?? 0) * (0.5 + (a.low[k] ?? 0)));
        score[i % BEATS_PER_BAR] += peak;
    });
    let best = 0;
    for (let p = 1; p < BEATS_PER_BAR; p++) if (score[p] > score[best]) best = p;
    return best;
};

/**
 * แทรกช่วงรัว: ท่อนที่ดนตรีแน่น (ความรัวสูง) ให้ 2 beat สุดท้ายของทุก 2 ห้องเป็นโน้ตถี่ต่อเนื่อง
 * ใช้ grid ที่ละเอียดที่สุดที่ยังห่างกว่า minGap (Normal = เขบ็ต 1 ชั้น, Hard = 2 ชั้นถ้าเพลงไม่เร็วเกิน)
 * ช่วงรัวไม่นับรวมโควตา — นี่คือจุดที่ "ควรรัว" ตามเพลง
 */
const addBursts = (points: GridPoint[], chosen: GridPoint[], cfg: DifficultyConfig, phase: number): GridPoint[] => {
    if (cfg.subdiv < 4 || points.length === 0) return chosen;
    const byBeat = new Map<number, GridPoint[]>();
    for (const p of points) {
        if (!byBeat.has(p.beat)) byBeat.set(p.beat, []);
        byBeat.get(p.beat)!.push(p);
    }
    const lastBeat = points[points.length - 1].beat;

    let result = chosen;
    let burstId = 0;
    for (let end = phase + BURST_EVERY_BEATS; end <= lastBeat; end += BURST_EVERY_BEATS) {
        const slots: GridPoint[] = [];
        for (let b = end - BURST_BEATS; b < end; b++) {
            const inBeat = byBeat.get(b) ?? [];
            // เขบ็ต 2 ชั้นเฉพาะ Hard และเฉพาะเมื่อยังห่างกว่า minGap (เพลงไม่เร็วเกิน)
            const step = inBeat.length > 1 ? inBeat[1].time - inBeat[0].time : Infinity;
            const fine = cfg.sixteenths === "always" && step >= cfg.minGap;
            for (const p of inBeat) if (p.level <= 1 || fine) slots.push(p);
        }
        if (slots.length < 4) continue;
        const busy = slots.reduce((sum, p) => sum + p.busy, 0) / slots.length;
        if (busy < BURST_BUSY) continue;
        const real = slots.filter(isCandidate);
        if (real.length < slots.length * BURST_FILL) continue;

        const from = real[0].time;
        const to = real[real.length - 1].time;
        // เอาโน้ตเดิมในช่วงออก รวมถึงโน้ตข้าง ๆ ที่ชิดเกิน minGap
        const kept = result.filter((p) => p.time <= from - cfg.minGap + 1e-9 || p.time >= to + cfg.minGap - 1e-9);
        const id = burstId++;
        result = [...kept, ...real.map((p) => ({ ...p, burst: id }))].sort((x, y) => x.time - y.time);
    }
    return result;
};

/* ---- แทร็กแยก (ถ้ามี) ---------------------------------------------- */

/** ช่วงรัวจากกลอง: กลองต้องตีแรงอย่างน้อยเท่านี้ (onset ของแทร็กกลอง, percentile 95 = 1)
 *  ฉาบ/ไฮแฮตที่เคาะเบา ๆ ทุกเขบ็ตอยู่ต่ำกว่านี้ — ฟิลกลอง (สแนร์/ทอม) อยู่สูงกว่า */
const DRUM_HIT = 0.6;
/** beat ที่นับเป็นฟิล: กลองตีแรงอย่างน้อยกี่ช่องจาก 4 ช่องเขบ็ต 2 ชั้น
 *  (ดูที่ความละเอียดนี้เสมอทุกระดับ — กลองเขบ็ต 1 ชั้นตามจังหวะปกติไม่ใช่ฟิล) */
const DRUM_FILL_HITS = 3;
/** ช่วงรัวจากกลองยาวได้ไม่เกินกี่ beat (ฟิลยาวสุดราว 1 ห้อง) และต้องห่างกันอย่างน้อยกี่ beat */
const DRUM_BURST_MAX_BEATS = 4;
/** ฟิล = แน่นกว่ากลองช่วงก่อนหน้าชัดเจน: 2 ห้องก่อนหน้าต้องตีแรงเฉลี่ยไม่เกินกี่ช่อง/beat
 *  (เพลงที่กลองตีเขบ็ต 2 ชั้นแน่นทั้งท่อน = จังหวะปกติของเพลงนั้น ไม่ใช่ฟิล) */
const DRUM_GROOVE_BEATS = 8;
const DRUM_GROOVE_MAX = 2.2;
const DRUM_BURST_REST_BEATS = 2;
/** ย้ำจากเสียงร้อง: ต้องมีเสียงร้องดังพอ (rms ของแทร็กร้อง) */
const VOCAL_PRESENT = 0.08;
/** พยางค์: onset ของแทร็กร้องต้องแรงอย่างน้อยเท่านี้ และห่างจากพยางค์ข้าง ๆ อย่างน้อยเท่านี้ (วินาที) */
const VOCAL_ONSET_FLOOR = 0.5;
const VOCAL_SYLLABLE_SEP = 0.15;
/** ความเหมือนของโน้ตที่ร้อง (correlation ของ chroma เทียบพยางค์แรกของกลุ่ม) ตั้งแต่เท่านี้ = ร้องโน้ตเดิม */
const VOCAL_SAME = 0.7;
/** พยางค์ในกลุ่มย้ำห่างกันได้ไม่เกินเท่านี้ (วินาที) — ห่างกว่านี้ถือว่าเป็นวลีใหม่ */
const VOCAL_MAX_GAP = 0.6;
/** ย้ำช่องเดิมได้เร็วสุดเท่านี้ (วินาที) — ฮุคร้องเขบ็ต 1 ชั้นที่ 126 BPM ห่างกันราว 0.24 วิ */
const VOCAL_JACK_MIN_GAP = 0.17;
const VOCAL_REPEAT_MIN = 3;
const VOCAL_REPEAT_MAX = 6;
/** ย้ำเฉพาะท่อนที่เข้มพอ (ฮุค/ท่อนดัง) — ท่อนเบาที่ลากเสียงเดียวยาว ๆ ไม่ต้องย้ำ */
const VOCAL_REPEAT_INTENSITY = 0.45;

const frameAt = (a: JimAnalysis, t: number) => Math.max(0, Math.round(t / a.frameSec));

/** ค่าสูงสุดของ env รอบ ๆ t (±tol วินาที) */
const peakNear = (env: Float32Array, a: JimAnalysis, t: number, tol: number): number => {
    const c = frameAt(a, t);
    const r = Math.max(1, Math.round(tol / a.frameSec));
    let v = 0;
    for (let f = Math.max(0, c - r); f <= Math.min(env.length - 1, c + r); f++) if (env[f] > v) v = env[f];
    return v;
};

/** จุดบน grid ที่ใกล้ t ที่สุด (เฉพาะที่ผ่าน filter) */
const nearestPoint = (points: GridPoint[], times: number[], t: number, ok: (p: GridPoint) => boolean): GridPoint | null => {
    const i = lowerBound(times, t);
    let best: GridPoint | null = null;
    for (let k = Math.max(0, i - 3); k <= Math.min(points.length - 1, i + 2); k++) {
        if (!ok(points[k])) continue;
        if (!best || Math.abs(points[k].time - t) < Math.abs(best.time - t)) best = points[k];
    }
    return best;
};

/** แทนที่โน้ตเดิมในช่วงของ group ด้วย group (รักษาระยะห่างขั้นต่ำกับโน้ตข้าง ๆ) */
const spliceIn = (chosen: GridPoint[], group: GridPoint[], minGap: number): GridPoint[] => {
    const from = group[0].time;
    const to = group[group.length - 1].time;
    const kept = chosen.filter((p) => p.time <= from - minGap + 1e-9 || p.time >= to + minGap - 1e-9);
    return [...kept, ...group].sort((x, y) => x.time - y.time);
};

/** จุดบน grid ที่ความยากนี้ใช้รัวได้ (Normal = เขบ็ต 1 ชั้น, Hard = 2 ชั้นถ้ายังห่างกว่า minGap) */
const burstSlotsOf = (inBeat: GridPoint[], cfg: DifficultyConfig): GridPoint[] => {
    const step = inBeat.length > 1 ? inBeat[1].time - inBeat[0].time : Infinity;
    const fine = cfg.sixteenths === "always" && step >= cfg.minGap;
    return inBeat.filter((p) => p.level <= 1 || fine);
};

/**
 * ช่วงรัวจากแทร็กกลอง — หาช่วงที่กลองตีแรงเกือบทุกจุดบน grid ติดกัน (ฟิลกลอง) ได้ทุกตำแหน่งในห้อง
 * ไม่ต้องเดาต้นห้อง เพราะดูจากกลองจริง
 */
const addDrumBursts = (a: JimAnalysis, points: GridPoint[], chosen: GridPoint[], cfg: DifficultyConfig): GridPoint[] => {
    const drums = a.drums;
    if (!drums || cfg.subdiv < 4 || points.length === 0) return chosen;
    const byBeat = new Map<number, GridPoint[]>();
    for (const p of points) {
        if (!byBeat.has(p.beat)) byBeat.set(p.beat, []);
        byBeat.get(p.beat)!.push(p);
    }
    const tol = 0.03;
    const env = drums.body ?? drums.onset;
    const isHit = (p: GridPoint) => peakNear(env, a, p.time, tol) >= DRUM_HIT;
    const lastBeat = points[points.length - 1].beat;
    const hitsPerBeat: number[] = [];
    for (let b = 0; b <= lastBeat; b++) hitsPerBeat.push((byBeat.get(b) ?? []).filter(isHit).length);
    const grooveBefore = (b: number) => {
        const from = Math.max(0, b - DRUM_GROOVE_BEATS);
        if (from === b) return 0;
        let sum = 0;
        for (let k = from; k < b; k++) sum += hitsPerBeat[k];
        return sum / (b - from);
    };
    /** beat นี้เป็นฟิลไหม (นับจากจุดเริ่มฟิล start) → คืนจุดที่จะวางโน้ต เฉพาะจุดที่กลองตีจริง */
    const filled = (b: number, start: number): GridPoint[] | null => {
        const inBeat = byBeat.get(b) ?? [];
        if (inBeat.length < 4 || hitsPerBeat[b] < DRUM_FILL_HITS) return null;
        if (grooveBefore(start) > DRUM_GROOVE_MAX) return null;
        const notes = burstSlotsOf(inBeat, cfg).filter(isHit);
        return notes.length > 0 ? notes : null;
    };

    let result = chosen;
    let burstId = 0;
    for (let b = 0; b <= lastBeat; b++) {
        const first = filled(b, b);
        if (!first) continue;
        const group = [...first];
        let len = 1;
        while (len < DRUM_BURST_MAX_BEATS) {
            const next = filled(b + len, b);
            if (!next) break;
            group.push(...next);
            len++;
        }
        // ฟิลจริงยาว ≥2 beat — beat เดียวนับเฉพาะที่กลองตีครบทุกช่อง (กันกลองตีขัดจังหวะในเพลงป๊อปกลายเป็นช่วงรัว)
        if (group.length < 3 || (len < 2 && hitsPerBeat[b] < 4)) continue;
        const id = burstId++;
        result = spliceIn(
            result,
            group.map((p) => ({ ...p, burst: id })),
            cfg.minGap
        );
        b += len + DRUM_BURST_REST_BEATS - 1;
    }
    return result;
};

/** chroma เฉลี่ยช่วงสระของพยางค์ (หลังจุดเริ่มเสียง 30–180 ms) แบบลบค่าเฉลี่ยออก — ใช้หา correlation */
const vowelChroma = (a: JimAnalysis, t: number): Float32Array | null => {
    const chroma = a.vocals?.chroma;
    if (!chroma) return null;
    const out = new Float32Array(CHROMA_BINS);
    const f0 = frameAt(a, t + 0.03);
    const f1 = frameAt(a, t + 0.18);
    let n = 0;
    for (let f = f0; f <= f1 && (f + 1) * CHROMA_BINS <= chroma.length; f++, n++) {
        for (let k = 0; k < CHROMA_BINS; k++) out[k] += chroma[f * CHROMA_BINS + k];
    }
    if (n === 0) return null;
    let mean = 0;
    for (let k = 0; k < CHROMA_BINS; k++) mean += out[k] / CHROMA_BINS;
    let norm = 0;
    for (let k = 0; k < CHROMA_BINS; k++) {
        out[k] -= mean;
        norm += out[k] * out[k];
    }
    norm = Math.sqrt(norm);
    if (norm < 1e-6) return null;
    for (let k = 0; k < CHROMA_BINS; k++) out[k] /= norm;
    return out;
};

const correlation = (x: Float32Array, y: Float32Array): number => {
    let sum = 0;
    for (let k = 0; k < CHROMA_BINS; k++) sum += x[k] * y[k];
    return sum;
};

/**
 * จุดเริ่มพยางค์ของเสียงร้อง — onset ของแทร็กร้องมียอดถี่มาก (ลูกคอ/พยัญชนะ/เปลี่ยนสระ ทุก 50–90 ms)
 * จึงเก็บเฉพาะยอดที่แรงที่สุดในรัศมี VOCAL_SYLLABLE_SEP และต้องมีเสียงร้องจริง (ไม่ใช่เสียงหายใจ/เสียงรั่ว)
 */
const vocalSyllables = (a: JimAnalysis, vocals: JimStemFeatures): number[] => {
    const peaks = findOnsetPeaks(vocals.onset, a.frameSec, VOCAL_ONSET_FLOOR).filter(
        (t) => peakNear(vocals.rms, a, t + 0.08, 0.06) >= VOCAL_PRESENT
    );
    const strength = (t: number) => vocals.onset[frameAt(a, t)] ?? 0;
    const byStrength = [...peaks].sort((x, y) => strength(y) - strength(x));
    const kept: number[] = [];
    for (const t of byStrength) {
        const i = lowerBound(kept, t);
        if (i < kept.length && kept[i] - t < VOCAL_SYLLABLE_SEP) continue;
        if (i > 0 && t - kept[i - 1] < VOCAL_SYLLABLE_SEP) continue;
        kept.splice(i, 0, t);
    }
    return kept;
};

/**
 * ย้ำจากแทร็กเสียงร้อง: พยางค์ ≥3 ตัวติดกันที่ร้องโน้ตเดิม (chroma เหมือนกัน) และห่างเท่า ๆ กัน
 * → วางโน้ตตรงพยางค์เหล่านั้นแล้วบังคับให้อยู่ช่องเดียวกัน (ดู assignLanes)
 */
const addVocalRepeats = (a: JimAnalysis, points: GridPoint[], chosen: GridPoint[], cfg: DifficultyConfig): GridPoint[] => {
    const vocals = a.vocals;
    if (!vocals?.chroma || points.length === 0) return chosen;
    const syllables = vocalSyllables(a, vocals);
    const tones = syllables.map((t) => vowelChroma(a, t));
    const times = points.map((p) => p.time);
    const usable = (p: GridPoint) => p.burst === undefined && levelAllowed(cfg, p);

    // ย้ำในช่องเดิมได้เร็วสุดแค่ไหน — ไม่เร็วกว่าระยะขั้นต่ำของความยากนั้น (Easy ห่างกว่ามาก)
    const jackGap = Math.max(cfg.minGap * 1.5, VOCAL_JACK_MIN_GAP);
    let result = chosen;
    let jackId = 0;
    let i = 0;
    while (i < syllables.length) {
        const base = tones[i];
        const first = base ? nearestPoint(points, times, syllables[i], usable) : null;
        if (!base || !first) {
            i++;
            continue;
        }
        // ต่อกลุ่มไปเรื่อย ๆ จนเจอพยางค์ที่ร้องโน้ตอื่น / ห่างเกิน / วางโน้ตไม่ได้
        const group: GridPoint[] = [first];
        let j = i + 1;
        while (j < syllables.length && group.length < VOCAL_REPEAT_MAX) {
            const tone = tones[j];
            if (!tone || correlation(base, tone) < VOCAL_SAME) break;
            if (syllables[j] - syllables[j - 1] > VOCAL_MAX_GAP) break;
            const p = nearestPoint(points, times, syllables[j], usable);
            if (!p || p.time - group[group.length - 1].time < jackGap - 1e-9) break;
            group.push(p);
            j++;
        }
        const intensity = group.reduce((sum, p) => sum + p.intensity, 0) / group.length;
        const from = group[0].time;
        const to = group[group.length - 1].time;
        const clashesBurst = result.some(
            (p) => p.burst !== undefined && p.time >= from - cfg.minGap && p.time <= to + cfg.minGap
        );
        if (group.length >= VOCAL_REPEAT_MIN && intensity >= VOCAL_REPEAT_INTENSITY && !clashesBurst) {
            const id = jackId++;
            result = spliceIn(
                result,
                group.map((p) => ({ ...p, jack: id })),
                cfg.minGap
            );
            i = j;
            continue;
        }
        i++;
    }
    return result;
};

/** ตำแหน่งที่เริ่มย้ำได้: ≥3 โน้ตติดกันที่เสียงคล้ายกันและห่างเท่า ๆ กัน (ไม่นับช่วงรัว) — คืนความยาว */
const jackLength = (points: GridPoint[], i: number): number => {
    const first = points[i];
    if (first.burst !== undefined || i + 1 >= points.length) return 0;
    const gap = points[i + 1].time - first.time;
    if (gap < JACK_MIN_GAP) return 0;
    let n = 1;
    while (n < JACK_MAX && i + n < points.length) {
        const prev = points[i + n - 1];
        const cur = points[i + n];
        if (cur.burst !== undefined) break;
        if (Math.abs(cur.time - prev.time - gap) > gap * JACK_EVEN) break;
        if (timbreDistance(first, cur) > JACK_TIMBRE || cur.level !== first.level) break;
        n++;
    }
    return n >= 3 ? n : 0;
};

/** ช่วงเวลาของแต่ละกลุ่ม (burst / jack) */
const spansOf = (points: GridPoint[], idOf: (p: GridPoint) => number | undefined): [number, number][] => {
    const spans = new Map<number, [number, number]>();
    for (const p of points) {
        const id = idOf(p);
        if (id === undefined) continue;
        const span = spans.get(id);
        if (span) span[1] = p.time;
        else spans.set(id, [p.time, p.time]);
    }
    return [...spans.values()];
};

/* ------------------------------------------------------------------ */
/* Lanes                                                              */
/* ------------------------------------------------------------------ */

const assignLanes = (
    points: GridPoint[],
    rand: () => number,
    minGap: number,
    laneCount: number,
    guessJacks: boolean
): number[] => {
    const lanes: number[] = [];
    const recent: number[] = [];
    let prevLane = -1;
    let prevTime = -Infinity;
    let run = 0;
    /** เสียงแบบนี้ (ปัดสัดส่วนย่านเสียง) เคยลงช่องไหน เมื่อไหร่ */
    const memory = new Map<string, { lane: number; time: number }>();
    const timbreKey = (p: GridPoint) => p.timbre.map((v) => Math.round(v * 4)).join("");
    let lastLow = -1;
    /* ย่านเสียงของเพลงส่วนใหญ่กองอยู่ตรงกลาง — แปลงเป็นอันดับ (0–1) ภายในเพลงนั้นเอง
       เสียงต่ำสุดของเพลงจึงไปช่องซ้ายสุด สูงสุดไปขวาสุด และทุกช่องถูกใช้พอ ๆ กัน */
    const sortedPitch = points.map((p) => p.pitch).sort((x, y) => x - y);
    const pitchRank = (pitch: number) =>
        sortedPitch.length > 1 ? lowerBound(sortedPitch, pitch) / (sortedPitch.length - 1) : 0.5;

    const push = (p: GridPoint, lane: number) => {
        lanes.push(lane);
        run = lane === prevLane ? run + 1 : 1;
        prevLane = lane;
        prevTime = p.time;
        recent.push(lane);
        if (recent.length > 8) recent.shift();
        memory.set(timbreKey(p), { lane, time: p.time });
    };

    /** ช่องที่ดีที่สุดสำหรับโน้ตเดี่ยว — ตามย่านเสียง + ความจำว่าเสียงนี้เคยลงช่องไหน + กระจาย */
    const pickLane = (p: GridPoint): number => {
        const gap = p.time - prevTime;
        const target = pitchRank(p.pitch) * (laneCount - 1);
        const remembered = memory.get(timbreKey(p));
        let bestLane = 0;
        let bestCost = Infinity;
        for (let lane = 0; lane < laneCount; lane++) {
            let cost = Math.abs(lane - target) * 1.0;
            cost += recent.filter((l) => l === lane).length * 0.35;
            cost += rand() * 0.6;
            if (remembered && remembered.lane === lane && p.time - remembered.time < TIMBRE_MEMORY_SEC) cost -= TIMBRE_MEMORY_PULL;
            if (lane === prevLane) {
                if (gap < Math.max(0.25, minGap * 2)) cost += 10; // ห้ามกดซ้ำ lane เดิมเร็ว ๆ
                if (run >= 2) cost += 5;
            }
            if (cost < bestCost) {
                bestCost = cost;
                bestLane = lane;
            }
        }
        return bestLane;
    };

    let i = 0;
    while (i < points.length) {
        const p = points[i];

        // ช่วงรัว: สลับ 2 ช่องติดกัน เลือกคู่ตามย่านเสียงเฉลี่ย และไม่ซ้ำคู่เดิมทุกครั้ง
        if (p.burst !== undefined) {
            let j = i;
            while (j < points.length && points[j].burst === p.burst) j++;
            const group = points.slice(i, j);
            const meanPitch = group.reduce((sum, q) => sum + q.pitch, 0) / group.length;
            let low = Math.max(0, Math.min(laneCount - 2, Math.floor(pitchRank(meanPitch) * (laneCount - 1))));
            if (low === lastLow && rand() < 0.6) low = low + 1 <= laneCount - 2 ? low + 1 : Math.max(0, low - 1);
            lastLow = low;
            const pair = [low, low + 1];
            // เริ่มด้วยช่องที่ไม่ใช่ช่องล่าสุด จะได้ไม่ต้องกดนิ้วเดิมซ้ำตอนเข้าช่วงรัว
            let k = pair[0] === prevLane ? 1 : pair[1] === prevLane ? 0 : rand() < 0.5 ? 0 : 1;
            for (const q of group) {
                push(q, pair[k]);
                k = 1 - k;
            }
            i = j;
            continue;
        }

        // ย้ำจากเสียงร้อง (แทร็กแยก): ทั้งกลุ่มช่องเดียวกัน
        if (p.jack !== undefined) {
            const lane = pickLane(p);
            let j = i;
            while (j < points.length && points[j].jack === p.jack) push(points[j++], lane);
            i = j;
            continue;
        }

        // ย้ำแบบเดาจากเพลงผสม (เมื่อไม่มีแทร็กเสียงร้อง): เสียงเดิมซ้ำ ๆ ห่างเท่า ๆ กัน → ช่องเดิม
        const n = guessJacks ? jackLength(points, i) : 0;
        if (n > 0) {
            const lane = pickLane(p);
            for (let k = 0; k < n; k++) push(points[i + k], lane);
            i += n;
            continue;
        }

        push(p, pickLane(p));
        i++;
    }
    return lanes;
};

/* ------------------------------------------------------------------ */
/* Holds                                                              */
/* ------------------------------------------------------------------ */

const meanRms = (a: JimAnalysis, from: number, to: number): number => {
    const f0 = Math.max(0, Math.round(from / a.frameSec));
    const f1 = Math.min(a.rms.length - 1, Math.round(to / a.frameSec));
    if (f1 < f0) return 0;
    let sum = 0;
    for (let f = f0; f <= f1; f++) sum += a.rms[f];
    return sum / (f1 - f0 + 1);
};

/* ------------------------------------------------------------------ */
/* Entry point                                                        */
/* ------------------------------------------------------------------ */

export const generateChart = (
    a: JimAnalysis,
    difficulty: JimDifficulty,
    seedKey: string,
    lanes: JimLaneCount = 4
): JimChart => {
    const cfg = DIFFICULTY_CONFIG[difficulty];
    const seed = lanes === 4 ? `${seedKey}:${difficulty}` : `${seedKey}:${difficulty}:${lanes}k`;
    const rand = mulberry32(hashSeed(seed));
    const beatSec = 60 / a.bpm;
    const energy = computeBeatEnergy(a);
    const busy = computeBeatBusy(a);
    const grid = buildGrid(a.beats, cfg.subdiv, a.duration);
    const points = scorePoints(a, grid, energy, busy, cfg, beatSec / cfg.subdiv);

    // 1) เลือกโน้ตทีละห้อง ตามโควตาที่ขึ้นกับความเข้มของท่อน แล้วแทรกช่วงรัวท้ายทุก 2 ห้องของท่อนที่แน่น
    const barPhase = estimateDownbeatPhase(a);
    const selected = selectNotes(points, a.beats, cfg);
    // มีแทร็กแยก → ใช้กลองจริง/เสียงร้องจริง · ไม่มี → เดาจากเพลงผสมแบบเดิม
    const withBursts = a.drums ? addDrumBursts(a, points, selected, cfg) : addBursts(points, selected, cfg, barPhase);
    const chosen = a.vocals ? addVocalRepeats(a, points, withBursts, cfg) : withBursts;

    // 2) lane
    const laneOf = assignLanes(chosen, rand, cfg.minGap, lanes, !a.vocals);
    const notes: JimNote[] = chosen.map((p, i) => ({ time: p.time, lane: laneOf[i] }));

    // 3) โน้ตคู่บน beat ที่หนักที่สุด — เฉพาะท่อนเข้ม (ฮุค) ให้รู้สึกว่า "ท่อนนี้มาแล้ว"
    if (cfg.chordRate > 0 && chosen.length > 0) {
        const onBeat = chosen.map((p, i) => ({ p, i })).filter(({ p }) => p.level === 0 && p.energy >= 0.5);
        const chordScore = (p: GridPoint) => p.strength * (0.3 + p.energy);
        const cut = [...onBeat].sort((x, y) => chordScore(y.p) - chordScore(x.p))[
            Math.floor(onBeat.length * cfg.chordRate)
        ]?.p;
        const half = Math.floor(lanes / 2);
        for (const { p, i } of onBeat) {
            if (cut === undefined || chordScore(p) <= chordScore(cut)) continue;
            const prevGap = i > 0 ? p.time - chosen[i - 1].time : Infinity;
            const nextGap = i + 1 < chosen.length ? chosen[i + 1].time - p.time : Infinity;
            // ต้องมีที่หายใจรอบ ๆ โน้ตคู่นิดหน่อย แต่ไม่มากจนท่อนฮุคที่ถี่ไม่ได้โน้ตคู่เลย
            if (prevGap < cfg.minGap * 1.4 || nextGap < cfg.minGap * 1.4) continue;
            // คู่ไปฝั่งตรงข้าม (มือซ้าย+มือขวา)
            const base = laneOf[i];
            const shift = Math.max(1, half - (rand() < 0.5 ? 0 : 1));
            let partner = base < lanes / 2 ? base + shift : base - shift;
            partner = Math.max(0, Math.min(lanes - 1, partner));
            if (partner === base) partner = base === 0 ? 1 : base - 1;
            notes.push({ time: p.time, lane: partner });
        }
        notes.sort((x, y) => x.time - y.time || x.lane - y.lane);
    }

    // 4) โน้ตค้าง — ต้องมีที่ว่างหลังโน้ต และเสียงยังลากต่อ
    const gridTimes = grid.filter((g) => g.level <= 1).map((g) => g.time);
    for (let i = 0; i < notes.length; i++) {
        const note = notes[i];
        const sameTime =
            (i > 0 && Math.abs(notes[i - 1].time - note.time) < 1e-6) ||
            (i + 1 < notes.length && Math.abs(notes[i + 1].time - note.time) < 1e-6);
        if (sameTime) continue;
        const next = i + 1 < notes.length ? notes[i + 1].time : a.duration;
        const gap = next - note.time;
        if (gap < cfg.holdMinGap) continue;
        const maxEnd = note.time + Math.min(MAX_HOLD, gap - Math.max(0.25, cfg.minGap * 1.5));
        const endIdx = lowerBound(gridTimes, maxEnd + 1e-6) - 1;
        if (endIdx < 0) continue;
        const end = gridTimes[endIdx];
        if (end - note.time < MIN_HOLD) continue;
        const attack = meanRms(a, note.time, note.time + 0.1);
        const sustain = meanRms(a, note.time + 0.1, end);
        if (attack <= 0 || sustain < attack * 0.55) continue;
        if (rand() > 0.75) continue;
        note.end = end;
    }

    return {
        difficulty,
        lanes,
        bpm: a.bpm,
        duration: a.duration,
        beats: a.beats,
        // ขอบรางเรืองแสงตามทั้งความดังและความรัว
        beatEnergy: energy.map((e, i) => Math.max(e, busy[i] ?? 0)),
        barPhase,
        patterns: {
            bursts: spansOf(chosen, (p) => p.burst),
            repeats: spansOf(chosen, (p) => p.jack),
            fromStems: Boolean(a.drums && a.vocals),
        },
        notes,
    };
};

/**
 * เดาว่า beat ตัวไหนเป็น "ต้นห้อง" (คืนค่า 0..3 = beat ลำดับที่ i % 4 === ค่านี้)
 *
 * ผลวิเคราะห์ไม่มี downbeat ให้ เลยดูจากโน้ตที่สร้างแล้ว: ต้นห้องมักเป็นจุดที่เสียงกระแทกหนักสุด
 * จึงมีโน้ต (และโน้ตคู่) ตกตรง beat มากกว่าตำแหน่งอื่น · ใช้แค่วาดเส้นแบ่งห้อง ผิดไปก็แค่เส้นเลื่อน
 */
export const estimateBarPhase = (beats: number[], notes: JimNote[], tolerance = 0.04): number => {
    const score = new Array(BEATS_PER_BAR).fill(0);
    let j = 0;
    beats.forEach((b, i) => {
        while (j < notes.length && notes[j].time < b - tolerance) j++;
        for (let k = j; k < notes.length && notes[k].time <= b + tolerance; k++) score[i % BEATS_PER_BAR]++;
    });
    let best = 0;
    for (let p = 1; p < BEATS_PER_BAR; p++) if (score[p] > score[best]) best = p;
    return best;
};
