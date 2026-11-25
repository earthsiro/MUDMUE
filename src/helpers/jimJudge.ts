import { JimGrade, JimJudgment, JimNote, JimResult } from "../types/jim";

/**
 * ตัดสินการกดของ MUDMUE Jim — pure ล้วน ไม่แตะ DOM/เสียง
 *
 * เวลาทั้งหมดเป็น "เวลาในเพลง" (วินาที) ที่ฝั่งเกมแปลงมาจาก AudioContext แล้ว
 * โน้ตค้างนับสองครั้ง: หัว (ตอนกด) และหาง (ปล่อยตอนจบหรือหลังจบ)
 */

export const JUDGE_WINDOWS = {
    perfect: 0.045,
    great: 0.09,
    good: 0.135,
    /** กดก่อนโน้ตเกินช่วง good แต่ยังไม่เกินนี้ = miss (กันการรัวปุ่ม) */
    earlyMiss: 0.18,
    /** ปล่อยโน้ตค้างก่อนจบได้ไม่เกินนี้โดยไม่เสีย */
    holdRelease: 0.15,
} as const;

export const JUDGMENT_WEIGHT: Record<JimJudgment, number> = {
    perfect: 1,
    great: 0.7,
    good: 0.4,
    miss: 0,
};

export interface JudgeNoteState {
    head: JimJudgment | null;
    tail: JimJudgment | null;
    holding: boolean;
}

export interface JudgeEvent {
    lane: number;
    judgment: JimJudgment;
    /** เวลากด − เวลาโน้ต (ลบ = เร็วไป) — null สำหรับ miss อัตโนมัติและหางโน้ตค้าง */
    delta: number | null;
    part: "head" | "tail";
    noteIndex: number;
}

export interface JudgeState {
    notes: JimNote[];
    states: JudgeNoteState[];
    laneQueues: number[][];
    lanePtr: number[];
    held: (number | null)[];
    counts: Record<JimJudgment, number>;
    combo: number;
    maxCombo: number;
    raw: number;
    judged: number;
    total: number;
}

export const createJudge = (notes: JimNote[], lanes = 4): JudgeState => {
    const laneQueues: number[][] = Array.from({ length: lanes }, () => []);
    notes.forEach((n, i) => laneQueues[n.lane]?.push(i));
    return {
        notes,
        states: notes.map(() => ({ head: null, tail: null, holding: false })),
        laneQueues,
        lanePtr: new Array(lanes).fill(0),
        held: new Array(lanes).fill(null),
        counts: { perfect: 0, great: 0, good: 0, miss: 0 },
        combo: 0,
        maxCombo: 0,
        raw: 0,
        judged: 0,
        total: notes.reduce((sum, n) => sum + (n.end !== undefined ? 2 : 1), 0),
    };
};

const record = (s: JudgeState, j: JimJudgment) => {
    s.counts[j]++;
    s.raw += JUDGMENT_WEIGHT[j];
    s.judged++;
    s.combo = j === "miss" ? 0 : s.combo + 1;
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;
};

export const judgeByDelta = (delta: number): JimJudgment => {
    const d = Math.abs(delta);
    if (d <= JUDGE_WINDOWS.perfect) return "perfect";
    if (d <= JUDGE_WINDOWS.great) return "great";
    if (d <= JUDGE_WINDOWS.good) return "good";
    return "miss";
};

const firstPending = (s: JudgeState, lane: number): number | null => {
    const q = s.laneQueues[lane];
    let p = s.lanePtr[lane];
    while (p < q.length && s.states[q[p]].head !== null) p++;
    s.lanePtr[lane] = p;
    return p < q.length ? q[p] : null;
};

const missNote = (s: JudgeState, idx: number, lane: number, events: JudgeEvent[]) => {
    const st = s.states[idx];
    st.head = "miss";
    record(s, "miss");
    events.push({ lane, judgment: "miss", delta: null, part: "head", noteIndex: idx });
    if (s.notes[idx].end !== undefined) {
        st.tail = "miss";
        record(s, "miss");
    }
};

/** กดปุ่ม lane ที่เวลา t */
export const pressLane = (s: JudgeState, lane: number, t: number): JudgeEvent | null => {
    if (lane < 0 || lane >= s.laneQueues.length || s.held[lane] !== null) return null;
    const idx = firstPending(s, lane);
    if (idx === null) return null;
    const note = s.notes[idx];
    const delta = t - note.time;
    if (delta < -JUDGE_WINDOWS.earlyMiss) return null;

    const judgment = judgeByDelta(delta);
    const st = s.states[idx];
    st.head = judgment;
    record(s, judgment);
    if (judgment === "miss") {
        if (note.end !== undefined) {
            st.tail = "miss";
            record(s, "miss");
        }
        return { lane, judgment, delta, part: "head", noteIndex: idx };
    }
    if (note.end !== undefined) {
        st.holding = true;
        s.held[lane] = idx;
    }
    return { lane, judgment, delta, part: "head", noteIndex: idx };
};

/** ปล่อยปุ่ม lane ที่เวลา t — มีผลเฉพาะตอนกำลังค้างโน้ตอยู่ */
export const releaseLane = (s: JudgeState, lane: number, t: number): JudgeEvent | null => {
    const idx = s.held[lane];
    if (idx === null || idx === undefined) return null;
    const note = s.notes[idx];
    const st = s.states[idx];
    st.holding = false;
    s.held[lane] = null;
    const judgment: JimJudgment = t >= (note.end ?? note.time) - JUDGE_WINDOWS.holdRelease ? "perfect" : "miss";
    st.tail = judgment;
    record(s, judgment);
    return { lane, judgment, delta: null, part: "tail", noteIndex: idx };
};

/** เรียกทุกเฟรม — ปัดโน้ตที่เลยไปแล้วเป็น miss และปิดโน้ตค้างที่จบแล้ว */
export const updateJudge = (s: JudgeState, t: number): JudgeEvent[] => {
    const events: JudgeEvent[] = [];
    for (let lane = 0; lane < s.laneQueues.length; lane++) {
        const heldIdx = s.held[lane];
        if (heldIdx !== null) {
            const note = s.notes[heldIdx];
            if (t >= (note.end ?? note.time)) {
                const st = s.states[heldIdx];
                st.holding = false;
                st.tail = "perfect";
                s.held[lane] = null;
                record(s, "perfect");
                events.push({ lane, judgment: "perfect", delta: null, part: "tail", noteIndex: heldIdx });
            }
        }
        for (;;) {
            const idx = firstPending(s, lane);
            if (idx === null || t - s.notes[idx].time <= JUDGE_WINDOWS.good) break;
            missNote(s, idx, lane, events);
        }
    }
    return events;
};

export const scoreOf = (s: JudgeState): number => (s.total > 0 ? Math.round((1_000_000 * s.raw) / s.total) : 0);

export const gradeOf = (score: number): JimGrade => {
    if (score >= 950_000) return "S";
    if (score >= 900_000) return "A";
    if (score >= 800_000) return "B";
    if (score >= 700_000) return "C";
    return "D";
};

export const resultOf = (s: JudgeState): JimResult => {
    const score = scoreOf(s);
    return {
        score,
        accuracy: s.total > 0 ? (100 * s.raw) / s.total : 0,
        maxCombo: s.maxCombo,
        counts: { ...s.counts },
        total: s.total,
        grade: gradeOf(score),
        fullCombo: s.total > 0 && s.counts.miss === 0 && s.judged === s.total,
        allPerfect: s.total > 0 && s.counts.perfect === s.total,
    };
};
