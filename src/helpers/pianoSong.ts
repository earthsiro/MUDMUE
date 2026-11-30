import { PianoHand, PianoHands, PianoNote, PianoSong } from "../types/piano";

import { ParsedMidi } from "./midiParse";

/**
 * แปลงไฟล์ MIDI เป็นเพลงสำหรับฝึก + เครื่องมือจัดช่วงคีย์ — pure ล้วน
 */

export const MIDDLE_C = 60;
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export const noteName = (midi: number): string => NOTE_NAMES[((midi % 12) + 12) % 12];
export const noteLabel = (midi: number): string => `${noteName(midi)}${Math.floor(midi / 12) - 1}`;
export const isBlackKey = (midi: number): boolean => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);

/**
 * แยกมือ
 * - มี track โน้ตตั้งแต่ 2 track: track ที่เสียงเฉลี่ยสูงสุด = มือขวา, ต่ำสุด = มือซ้าย
 *   (ไฟล์เปียโนส่วนใหญ่แยก track ตามมืออยู่แล้ว) track อื่นแยกตามโน้ตทีละตัว
 * - track เดียว: โน้ตตั้งแต่ C กลาง (C4) ขึ้นไป = ขวา ต่ำกว่า = ซ้าย
 */
export const songFromMidi = (midi: ParsedMidi, id: string, title: string): PianoSong => {
    // channel 10 (index 9) คือกลอง ไม่ใช่โน้ตเปียโน
    const notes = midi.notes.filter((n) => n.channel !== 9);
    const byTrack = new Map<number, number[]>();
    for (const n of notes) {
        if (!byTrack.has(n.track)) byTrack.set(n.track, []);
        byTrack.get(n.track)!.push(n.midi);
    }
    const avg = [...byTrack.entries()]
        .map(([track, pitches]) => ({ track, avg: pitches.reduce((s, p) => s + p, 0) / pitches.length }))
        .sort((a, b) => b.avg - a.avg);
    const rightTrack = avg.length >= 2 ? avg[0].track : -1;
    const leftTrack = avg.length >= 2 ? avg[avg.length - 1].track : -1;

    const handOf = (n: { midi: number; track: number }): PianoHand => {
        if (n.track === rightTrack) return "right";
        if (n.track === leftTrack) return "left";
        return n.midi >= MIDDLE_C ? "right" : "left";
    };

    return {
        id,
        title,
        notes: notes.map((n) => ({
            midi: n.midi,
            start: n.start,
            end: Math.max(n.end, n.start + 0.05),
            velocity: n.velocity,
            hand: handOf(n),
        })),
        duration: midi.duration,
        bpm: midi.bpm,
        bars: midi.bars,
    };
};

/** โน้ตที่ต้องกดเองตามมือที่เลือกฝึก */
export const isPracticed = (note: PianoNote, hands: PianoHands): boolean => hands === "both" || note.hand === hands;

/* ------------------------------------------------------------------ */
/* ช่วงคีย์                                                              */
/* ------------------------------------------------------------------ */

/** หน้าต่าง 25 คีย์ (เริ่มที่ C) ที่ครอบโน้ตได้มากที่สุด */
export const best25Window = (notes: PianoNote[]): number => {
    if (notes.length === 0) return 48;
    let best = 48;
    let bestCount = -1;
    for (let low = 12; low <= 96; low += 12) {
        const count = notes.filter((n) => n.midi >= low && n.midi <= low + 24).length;
        if (count > bestCount) {
            bestCount = count;
            best = low;
        }
    }
    return best;
};

/** ย้ายโน้ตที่อยู่นอกช่วงเข้ามาทีละ octave (เสียงยังเป็นตัวเดิม แค่สูง/ต่ำต่างไป) */
export const fitToRange = (notes: PianoNote[], low: number, high: number): PianoNote[] =>
    notes.map((n) => {
        let m = n.midi;
        while (m < low) m += 12;
        while (m > high) m -= 12;
        return m === n.midi ? n : { ...n, midi: m };
    });

/** ช่วงคีย์ที่จะวาดบนจอ: ครอบทุกโน้ต เริ่มที่ C จบที่ C และกว้างอย่างน้อย 2 octave */
export const displayRange = (notes: PianoNote[]): { low: number; high: number } => {
    if (notes.length === 0) return { low: 48, high: 72 };
    const min = Math.min(...notes.map((n) => n.midi));
    const max = Math.max(...notes.map((n) => n.midi));
    let low = Math.floor(min / 12) * 12;
    let high = Math.ceil(max / 12) * 12;
    while (high - low < 24) {
        if (low > 21) low -= 12;
        else high += 12;
    }
    return { low, high };
};

/* ------------------------------------------------------------------ */
/* เพลงตัวอย่าง                                                          */
/* ------------------------------------------------------------------ */

/** [โน้ต, จำนวน beat] — null = หยุด */
type Line = [number | null, number][];

const build = (id: string, title: string, bpm: number, right: Line, left: Line, beatsPerBar = 4): PianoSong => {
    const beat = 60 / bpm;
    const toNotes = (line: Line, hand: PianoHand): PianoNote[] => {
        const out: PianoNote[] = [];
        let t = 0;
        for (const [midi, beats] of line) {
            if (midi !== null) out.push({ midi, start: t * beat, end: (t + beats) * beat - 0.02, velocity: 80, hand });
            t += beats;
        }
        return out;
    };
    const notes = [...toNotes(right, "right"), ...toNotes(left, "left")].sort((a, b) => a.start - b.start || a.midi - b.midi);
    const duration = Math.max(...notes.map((n) => n.end));
    const bars: number[] = [];
    for (let t = 0; t <= duration + 0.01; t += beat * beatsPerBar) bars.push(t);
    return { id, title, notes, duration, bpm, bars };
};

const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69;
const C3 = 48, E3 = 52, F3 = 53, G3 = 55, B2 = 47;

export const DEMO_SONGS: PianoSong[] = [
    build(
        "demo:twinkle",
        "ตัวอย่าง · Twinkle Twinkle Little Star",
        90,
        [
            [C4, 1], [C4, 1], [G4, 1], [G4, 1], [A4, 1], [A4, 1], [G4, 2],
            [F4, 1], [F4, 1], [E4, 1], [E4, 1], [D4, 1], [D4, 1], [C4, 2],
            [G4, 1], [G4, 1], [F4, 1], [F4, 1], [E4, 1], [E4, 1], [D4, 2],
            [G4, 1], [G4, 1], [F4, 1], [F4, 1], [E4, 1], [E4, 1], [D4, 2],
            [C4, 1], [C4, 1], [G4, 1], [G4, 1], [A4, 1], [A4, 1], [G4, 2],
            [F4, 1], [F4, 1], [E4, 1], [E4, 1], [D4, 1], [D4, 1], [C4, 2],
        ],
        [
            [C3, 4], [F3, 2], [C3, 2], [F3, 2], [C3, 2], [G3, 2], [C3, 2],
            [C3, 2], [G3, 2], [C3, 2], [G3, 2], [C3, 2], [G3, 2], [C3, 2], [G3, 2],
            [C3, 4], [F3, 2], [C3, 2], [F3, 2], [C3, 2], [G3, 2], [C3, 2],
        ]
    ),
    build(
        "demo:ode",
        "ตัวอย่าง · Ode to Joy (Beethoven)",
        100,
        [
            [E4, 1], [E4, 1], [F4, 1], [G4, 1], [G4, 1], [F4, 1], [E4, 1], [D4, 1],
            [C4, 1], [C4, 1], [D4, 1], [E4, 1], [E4, 1.5], [D4, 0.5], [D4, 2],
            [E4, 1], [E4, 1], [F4, 1], [G4, 1], [G4, 1], [F4, 1], [E4, 1], [D4, 1],
            [C4, 1], [C4, 1], [D4, 1], [E4, 1], [D4, 1.5], [C4, 0.5], [C4, 2],
        ],
        [
            [C3, 4], [G3, 4], [E3, 4], [G3, 2], [B2, 2],
            [C3, 4], [G3, 4], [E3, 2], [G3, 2], [C3, 4],
        ]
    ),
];
