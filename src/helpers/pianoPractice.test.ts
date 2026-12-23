import { DEMO_SONGS, best25Window, displayRange, fitToRange, noteLabel, songFromMidi } from "./pianoSong";
import { createPractice, practiceAccuracy, practiceFinished, pressPractice, stepPractice } from "./pianoPractice";
import { describe, expect, it } from "vitest";

import { ParsedMidi } from "./midiParse";
import { PianoSong } from "../types/piano";

const song = (notes: [number, number, "left" | "right"][], duration = 5): PianoSong => ({
    id: "t",
    title: "t",
    notes: notes.map(([midi, start, hand]) => ({ midi, start, end: start + 0.4, velocity: 80, hand })),
    duration,
    bpm: 120,
    bars: [],
});

describe("pianoSong", () => {
    it("แยกมือตาม track: เสียงเฉลี่ยสูง = ขวา, ต่ำ = ซ้าย, ข้ามกลอง", () => {
        const midi: ParsedMidi = {
            format: 1,
            tracks: [],
            bpm: 120,
            timeSignature: { numerator: 4, denominator: 4 },
            bars: [],
            duration: 2,
            notes: [
                { midi: 50, start: 0, end: 1, velocity: 80, channel: 0, track: 2 },
                { midi: 72, start: 0, end: 1, velocity: 80, channel: 0, track: 1 },
                { midi: 58, start: 1, end: 2, velocity: 80, channel: 0, track: 1 }, // track ขวา ถึงจะต่ำ
                { midi: 36, start: 1, end: 2, velocity: 80, channel: 9, track: 3 }, // กลอง
            ],
        };
        const s = songFromMidi(midi, "x", "x");
        expect(s.notes.map((n) => [n.midi, n.hand])).toEqual([
            [50, "left"],
            [72, "right"],
            [58, "right"],
        ]);
    });

    it("track เดียว: แยกที่ C กลาง", () => {
        const midi = {
            format: 0, tracks: [], bpm: 120, timeSignature: { numerator: 4, denominator: 4 }, bars: [], duration: 1,
            notes: [
                { midi: 59, start: 0, end: 1, velocity: 80, channel: 0, track: 0 },
                { midi: 60, start: 0, end: 1, velocity: 80, channel: 0, track: 0 },
            ],
        } satisfies ParsedMidi;
        expect(songFromMidi(midi, "x", "x").notes.map((n) => n.hand)).toEqual(["left", "right"]);
    });

    it("ย้ายโน้ตให้อยู่ใน 25 คีย์ และช่วงที่วาด", () => {
        const s = song([[40, 0, "left"], [62, 1, "right"], [64, 2, "right"], [74, 3, "right"], [90, 4, "right"]]);
        const low = best25Window(s.notes);
        expect(low).toBe(60); // 60–84 ครอบ 62, 64, 74 (3 ตัว) มากกว่า 48–72 (2 ตัว)
        const fitted = fitToRange(s.notes, low, low + 24);
        expect(fitted.map((n) => n.midi)).toEqual([64, 62, 64, 74, 78]);
        expect(displayRange(fitted)).toEqual({ low: 60, high: 84 });
        expect(noteLabel(60)).toBe("C4");
    });

    it("เพลงตัวอย่างมีทั้งสองมือ", () => {
        for (const d of DEMO_SONGS) {
            expect(d.notes.some((n) => n.hand === "left")).toBe(true);
            expect(d.notes.some((n) => n.hand === "right")).toBe(true);
        }
    });
});

describe("โหมดรอกด", () => {
    const s0 = () => song([[60, 1, "right"], [64, 2, "right"], [67, 2, "right"], [48, 2, "left"]]);

    it("หยุดรอที่โน้ตถัดไปจนกว่าจะกดถูก", () => {
        const s = createPractice(s0(), { mode: "wait", hands: "right", anyOctave: false });
        stepPractice(s, 3, 1);
        expect(s.t).toBe(1);
        expect(s.waiting).toBe(true);
        expect(pressPractice(s, 62, 1)).toBe("wrong");
        expect(s.t).toBe(1);
        expect(pressPractice(s, 60, 1)).toBe("hit");
        stepPractice(s, 3, 1);
        expect(s.t).toBe(2);
    });

    it("คอร์ดต้องกดครบทุกตัว (มือที่ไม่ได้ฝึกไม่นับ)", () => {
        const s = createPractice(s0(), { mode: "wait", hands: "right", anyOctave: false });
        stepPractice(s, 1.5, 1);
        pressPractice(s, 60, 1);
        stepPractice(s, 2, 1);
        pressPractice(s, 64, 1);
        expect(s.waiting).toBe(true);
        pressPractice(s, 67, 1);
        expect(s.waiting).toBe(false);
        stepPractice(s, 5, 1);
        expect(practiceFinished(s)).toBe(true);
        expect(practiceAccuracy(s)).toBe(100);
    });

    it("กดล่วงหน้าเล็กน้อยได้ ไม่ต้องรอหยุด", () => {
        const s = createPractice(s0(), { mode: "wait", hands: "right", anyOctave: false });
        stepPractice(s, 0.85, 1);
        expect(pressPractice(s, 60, 1)).toBe("hit");
        stepPractice(s, 0.3, 1);
        expect(s.t).toBeCloseTo(1.15);
        expect(s.waiting).toBe(false);
    });

    it("กด octave ไหนก็ได้ถ้าเปิด anyOctave", () => {
        const s = createPractice(s0(), { mode: "wait", hands: "right", anyOctave: true });
        stepPractice(s, 2, 1);
        expect(pressPractice(s, 72, 1)).toBe("hit");
    });
});

describe("โหมดตามจังหวะ", () => {
    it("กดในช่วง = ถูก, ปล่อยเลย = พลาด, กดมั่ว = ผิด", () => {
        const s = createPractice(song([[60, 1, "right"], [62, 2, "right"]]), {
            mode: "realtime",
            hands: "both",
            anyOctave: false,
        });
        stepPractice(s, 0.9, 1);
        expect(pressPractice(s, 60, 1)).toBe("hit");
        expect(pressPractice(s, 65, 1)).toBe("wrong");
        stepPractice(s, 1.5, 1);
        expect(s.missed).toBe(1);
        expect(s.result).toEqual(["hit", "missed"]);
        expect(s.bestStreak).toBe(1);
    });

    it("ช่วงกดยืดตามความเร็ว (ช้าลงครึ่งหนึ่ง = ช่วงในเวลาเพลงแคบลง แต่เวลาจริงเท่าเดิม)", () => {
        const s = createPractice(song([[60, 1, "right"]]), { mode: "realtime", hands: "both", anyOctave: false });
        stepPractice(s, (1 - 0.15) / 0.5, 0.5); // t = 0.85 → ห่าง 0.15 วิเพลง = 0.3 วิจริง
        expect(pressPractice(s, 60, 0.5)).toBe("wrong");
    });
});
