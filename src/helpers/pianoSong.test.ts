import {
    DEMO_SONGS,
    MIDDLE_C,
    best25Window,
    displayRange,
    fitToRange,
    isBlackKey,
    isPracticed,
    noteLabel,
    noteName,
    songFromMidi,
} from "./pianoSong";
import { MidiNote, ParsedMidi } from "./midiParse";
import { describe, expect, it } from "vitest";

import { PianoNote } from "../types/piano";

const midiNote = (midi: number, track: number, start = 0, channel = 0): MidiNote => ({
    midi,
    start,
    end: start + 0.5,
    velocity: 80,
    channel,
    track,
});

const parsed = (notes: MidiNote[]): ParsedMidi => ({
    format: 1,
    tracks: [],
    notes,
    bpm: 120,
    timeSignature: { numerator: 4, denominator: 4 },
    bars: [0, 2],
    duration: 4,
});

const note = (midi: number, hand: PianoNote["hand"] = "right"): PianoNote => ({
    midi,
    start: 0,
    end: 0.5,
    velocity: 80,
    hand,
});

describe("ชื่อโน้ต", () => {
    it("C กลาง = C4 · ชื่อวนทุก octave · คีย์ดำถูกตัว", () => {
        expect(noteLabel(MIDDLE_C)).toBe("C4");
        expect(noteLabel(69)).toBe("A4");
        expect(noteName(61)).toBe("C#");
        expect(noteName(73)).toBe("C#");
        expect([60, 61, 62, 63, 64, 65, 66].map(isBlackKey)).toEqual([false, true, false, true, false, false, true]);
    });
});

describe("songFromMidi: แยกมือ", () => {
    it("หลาย track → track เสียงสูงสุด = ขวา, ต่ำสุด = ซ้าย (แม้โน้ตบางตัวจะข้าม C กลาง)", () => {
        const song = songFromMidi(parsed([midiNote(72, 0), midiNote(55, 0), midiNote(48, 1), midiNote(62, 1)]), "x", "x");
        // track 0 เฉลี่ย 63.5 > track 1 เฉลี่ย 55 → track 0 ขวาทั้งหมด (รวม G3) · track 1 ซ้ายทั้งหมด (รวม D4)
        expect(song.notes.map((n) => [n.midi, n.hand])).toEqual([
            [72, "right"],
            [55, "right"],
            [48, "left"],
            [62, "left"],
        ]);
    });

    it("track เดียว → แยกที่ C กลาง (C4 ขึ้นไป = ขวา)", () => {
        const song = songFromMidi(parsed([midiNote(60, 0), midiNote(59, 0)]), "x", "x");
        expect(song.notes.map((n) => n.hand)).toEqual(["right", "left"]);
    });

    it("ตัดโน้ตกลอง (channel 10) ทิ้ง · โน้ตสั้นมากยืดให้ยาวอย่างน้อย 50 ms", () => {
        const tiny = { ...midiNote(64, 0), end: 0 };
        const song = songFromMidi(parsed([tiny, midiNote(36, 0, 0, 9)]), "x", "x");
        expect(song.notes).toHaveLength(1);
        expect(song.notes[0].end).toBeCloseTo(0.05);
    });
});

describe("เลือกมือที่ฝึก", () => {
    it("both = ทุกโน้ต · ขวา/ซ้าย = เฉพาะมือนั้น", () => {
        expect(isPracticed(note(60, "left"), "both")).toBe(true);
        expect(isPracticed(note(60, "left"), "right")).toBe(false);
        expect(isPracticed(note(60, "left"), "left")).toBe(true);
    });
});

describe("ช่วงคีย์ (SMK-25)", () => {
    it("best25Window เลือกหน้าต่าง 25 คีย์ที่เริ่มที่ C และครอบโน้ตได้มากสุด", () => {
        expect(best25Window([note(60), note(64), note(67), note(72), note(84)])).toBe(60);
        expect(best25Window([])).toBe(48);
    });

    it("fitToRange ย้ายโน้ตนอกช่วงเข้ามาทีละ octave และไม่แตะโน้ตที่อยู่ในช่วงอยู่แล้ว", () => {
        const inside = note(64);
        const out = fitToRange([note(40), inside, note(90)], 60, 84);
        expect(out.map((n) => n.midi)).toEqual([64, 64, 78]);
        expect(out[1]).toBe(inside);
    });

    it("displayRange เริ่มและจบที่ C และกว้างอย่างน้อย 2 octave", () => {
        // แคบกว่า 2 octave → ขยายลงด้านล่างก่อน (ฝั่งมือซ้ายมักต้องการที่มากกว่า)
        expect(displayRange([note(64), note(67)])).toEqual({ low: 48, high: 72 });
        expect(displayRange([note(50), note(90)])).toEqual({ low: 48, high: 96 });
        expect(displayRange([])).toEqual({ low: 48, high: 72 });
    });
});

describe("เพลงตัวอย่าง", () => {
    it("มีทั้งสองมือ · โน้ตเรียงตามเวลา · ห้องแรกเริ่มที่ 0", () => {
        for (const song of DEMO_SONGS) {
            expect(new Set(song.notes.map((n) => n.hand))).toEqual(new Set(["left", "right"]));
            song.notes.forEach((n, i) => {
                expect(n.end).toBeGreaterThan(n.start);
                if (i > 0) expect(n.start).toBeGreaterThanOrEqual(song.notes[i - 1].start);
            });
            expect(song.bars[0]).toBe(0);
            expect(song.duration).toBeGreaterThan(0);
        }
    });
});
