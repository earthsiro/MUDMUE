import { PianoHands, PianoMode, PianoNote, PianoSong } from "../types/piano";

import { isPracticed } from "./pianoSong";

/**
 * ตัวคุมการฝึกเปียโน — pure ล้วน (เกมส่งเวลาที่ผ่านไปกับการกดเข้ามา)
 *
 * - รอกด: เวลาเพลงเดินไปจนถึงคอร์ดถัดไปแล้วหยุดรอจนกดครบทุกตัวในคอร์ด
 *   กดล่วงหน้าได้นิดหน่อย (ก่อนถึง 0.25 วินาทีของเพลง) จะได้เล่นต่อเนื่องได้เมื่อคล่องแล้ว
 * - ตามจังหวะ: เวลาเดินตลอด กดในช่วง ±0.2 วินาที (เวลาจริง) = ถูก เลยไป = พลาด
 *
 * "คอร์ด" = โน้ตที่ต้องกดที่เริ่มห่างกันไม่เกิน 40 ms
 */

const CHORD_TOL = 0.04;
const WAIT_EARLY = 0.25;
const REALTIME_WINDOW = 0.2;

export type NoteResult = "pending" | "hit" | "missed";

export interface Chord {
    time: number;
    /** index ใน song.notes */
    notes: number[];
}

export interface PracticeOptions {
    mode: PianoMode;
    hands: PianoHands;
    anyOctave: boolean;
}

export interface PracticeState {
    notes: PianoNote[];
    practiced: boolean[];
    result: NoteResult[];
    chords: Chord[];
    chordIdx: number;
    t: number;
    waiting: boolean;
    duration: number;
    opts: PracticeOptions;
    correct: number;
    wrong: number;
    missed: number;
    streak: number;
    bestStreak: number;
    total: number;
}

export const buildChords = (notes: PianoNote[], practiced: boolean[]): Chord[] => {
    const chords: Chord[] = [];
    notes.forEach((n, i) => {
        if (!practiced[i]) return;
        const last = chords[chords.length - 1];
        if (last && n.start - last.time <= CHORD_TOL) last.notes.push(i);
        else chords.push({ time: n.start, notes: [i] });
    });
    return chords;
};

export const createPractice = (song: PianoSong, opts: PracticeOptions, startAt = 0): PracticeState => {
    const notes = [...song.notes].sort((a, b) => a.start - b.start || a.midi - b.midi);
    const practiced = notes.map((n) => isPracticed(n, opts.hands));
    const chords = buildChords(notes, practiced);
    let chordIdx = 0;
    while (chordIdx < chords.length && chords[chordIdx].time < startAt - 1e-6) chordIdx++;
    const result: NoteResult[] = notes.map((n, i) => (practiced[i] && n.start < startAt - 1e-6 ? "missed" : "pending"));
    return {
        notes,
        practiced,
        result,
        chords,
        chordIdx,
        t: startAt,
        waiting: false,
        duration: song.duration,
        opts,
        correct: 0,
        wrong: 0,
        missed: 0,
        streak: 0,
        bestStreak: 0,
        total: practiced.filter((p, i) => p && notes[i].start >= startAt - 1e-6).length,
    };
};

const sameNote = (a: number, b: number, anyOctave: boolean) => (anyOctave ? (((a - b) % 12) + 12) % 12 === 0 : a === b);

const chordDone = (s: PracticeState, c: Chord) => c.notes.every((i) => s.result[i] !== "pending");

const markHit = (s: PracticeState, i: number) => {
    s.result[i] = "hit";
    s.correct++;
    s.streak++;
    if (s.streak > s.bestStreak) s.bestStreak = s.streak;
};

/** เดินเวลา `dtReal` วินาที (เวลาจริง) ที่ความเร็ว `speed` */
export const stepPractice = (s: PracticeState, dtReal: number, speed: number): void => {
    const target = s.t + dtReal * speed;
    if (s.opts.mode === "wait") {
        while (s.chordIdx < s.chords.length && chordDone(s, s.chords[s.chordIdx])) s.chordIdx++;
        const next = s.chords[s.chordIdx];
        if (next && target >= next.time) {
            s.t = next.time;
            s.waiting = true;
        } else {
            s.t = target;
            s.waiting = false;
        }
        return;
    }
    s.t = target;
    const window = REALTIME_WINDOW * speed;
    while (s.chordIdx < s.chords.length) {
        const c = s.chords[s.chordIdx];
        if (s.t - c.time <= window) break;
        for (const i of c.notes) {
            if (s.result[i] === "pending") {
                s.result[i] = "missed";
                s.missed++;
                s.streak = 0;
            }
        }
        s.chordIdx++;
    }
};

/** กดคีย์ `midi` — คืนว่าถูก/ผิด (ปล่อยคีย์ไม่ต้องแจ้ง) */
export const pressPractice = (s: PracticeState, midi: number, speed: number): "hit" | "wrong" => {
    const { anyOctave } = s.opts;
    if (s.opts.mode === "wait") {
        const c = s.chords[s.chordIdx];
        if (c && s.t >= c.time - WAIT_EARLY * speed) {
            const i = c.notes.find((idx) => s.result[idx] === "pending" && sameNote(s.notes[idx].midi, midi, anyOctave));
            if (i !== undefined) {
                markHit(s, i);
                if (chordDone(s, c)) {
                    s.chordIdx++;
                    s.waiting = false;
                }
                return "hit";
            }
        }
    } else {
        const window = REALTIME_WINDOW * speed;
        let best: number | null = null;
        for (let k = s.chordIdx; k < s.chords.length && s.chords[k].time - s.t <= window; k++) {
            for (const idx of s.chords[k].notes) {
                if (s.result[idx] !== "pending" || !sameNote(s.notes[idx].midi, midi, anyOctave)) continue;
                if (Math.abs(s.notes[idx].start - s.t) > window) continue;
                if (best === null || Math.abs(s.notes[idx].start - s.t) < Math.abs(s.notes[best].start - s.t)) best = idx;
            }
        }
        if (best !== null) {
            markHit(s, best);
            return "hit";
        }
    }
    s.wrong++;
    s.streak = 0;
    return "wrong";
};

export const practiceFinished = (s: PracticeState): boolean =>
    s.chordIdx >= s.chords.length && s.t >= Math.min(s.duration, (s.chords[s.chords.length - 1]?.time ?? 0) + 1.5);

/** ความแม่น 0–100: กดถูก ÷ (โน้ตทั้งหมด + กดผิด) */
export const practiceAccuracy = (s: PracticeState): number =>
    s.total + s.wrong > 0 ? (100 * s.correct) / (s.total + s.wrong) : 0;

/** โน้ตที่รอให้กดอยู่ตอนนี้ (ไว้ไฮไลต์คีย์) */
export const pendingNow = (s: PracticeState): number[] => {
    const c = s.chords[s.chordIdx];
    if (!c || (s.opts.mode === "wait" && !s.waiting && c.time - s.t > WAIT_EARLY)) return [];
    if (s.opts.mode === "realtime" && Math.abs(c.time - s.t) > REALTIME_WINDOW) return [];
    return c.notes.filter((i) => s.result[i] === "pending");
};
