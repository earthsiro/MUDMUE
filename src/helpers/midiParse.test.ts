import { MidiParseError, parseMidi } from "./midiParse";
import { describe, expect, it } from "vitest";

/* ---- ตัวช่วยเขียนไฟล์ MIDI สำหรับเทส ---------------------------------- */

const vlq = (n: number): number[] => {
    const out = [n & 0x7f];
    while ((n >>= 7)) out.unshift((n & 0x7f) | 0x80);
    return out;
};
const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
const u16 = (n: number) => [(n >> 8) & 0xff, n & 0xff];
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

/** event = [delta, ...bytes] */
const track = (events: number[][]): number[] => {
    const body = events.flatMap(([delta, ...bytes]) => [...vlq(delta), ...bytes]);
    const withEnd = [...body, 0, 0xff, 0x2f, 0];
    return [...ascii("MTrk"), ...u32(withEnd.length), ...withEnd];
};
const midiFile = (format: number, ppq: number, tracks: number[][]): Uint8Array =>
    new Uint8Array([...ascii("MThd"), ...u32(6), ...u16(format), ...u16(tracks.length), ...u16(ppq), ...tracks.flat()]);

const tempo = (bpm: number) => {
    const us = Math.round(60_000_000 / bpm);
    return [0xff, 0x51, 3, (us >> 16) & 0xff, (us >> 8) & 0xff, us & 0xff];
};
const name = (s: string) => [0xff, 0x03, s.length, ...ascii(s)];

describe("parseMidi", () => {
    it("format 0: โน้ตเป็นวินาทีตาม tempo 120", () => {
        const m = parseMidi(
            midiFile(0, 480, [
                track([
                    [0, ...tempo(120)],
                    [0, 0x90, 60, 100],
                    [480, 0x80, 60, 0],
                    [0, 0x90, 64, 90],
                    [960, 0x80, 64, 0],
                ]),
            ])
        );
        expect(m.bpm).toBeCloseTo(120);
        expect(m.notes).toEqual([
            { midi: 60, start: 0, end: 0.5, velocity: 100, channel: 0, track: 0 },
            { midi: 64, start: 0.5, end: 1.5, velocity: 90, channel: 0, track: 0 },
        ]);
        expect(m.duration).toBeCloseTo(1.5);
    });

    it("running status และ note-on velocity 0 = ปล่อย", () => {
        const m = parseMidi(
            midiFile(0, 96, [
                track([
                    [0, 0x90, 60, 80],
                    [0, 62, 80], // running status: note on 62
                    [96, 60, 0], // note on vel 0 = off
                    [0, 62, 0],
                ]),
            ])
        );
        expect(m.notes.map((n) => [n.midi, n.end])).toEqual([
            [60, 0.5],
            [62, 0.5],
        ]);
    });

    it("tempo เปลี่ยนกลางเพลง", () => {
        const m = parseMidi(
            midiFile(0, 100, [
                track([
                    [0, ...tempo(60)], // 1 วินาที/ตัวดำ
                    [0, 0x90, 60, 80],
                    [100, 0x80, 60, 0], // 1.0 s
                    [0, ...tempo(120)], // 0.5 วินาที/ตัวดำ
                    [0, 0x90, 62, 80],
                    [100, 0x80, 62, 0], // 1.5 s
                ]),
            ])
        );
        expect(m.notes[1].start).toBeCloseTo(1);
        expect(m.notes[1].end).toBeCloseTo(1.5);
    });

    it("format 1: หลาย track พร้อมชื่อ, tempo อยู่ใน track แรก", () => {
        const m = parseMidi(
            midiFile(1, 480, [
                track([[0, ...tempo(100)], [0, ...name("Conductor")]]),
                track([[0, ...name("Right Hand")], [0, 0x90, 72, 90], [480, 0x80, 72, 0]]),
                track([[0, ...name("Left Hand")], [0, 0x91, 48, 70], [960, 0x81, 48, 0]]),
            ])
        );
        expect(m.tracks.map((t) => t.name)).toEqual(["Conductor", "Right Hand", "Left Hand"]);
        expect(m.notes.find((n) => n.midi === 72)).toMatchObject({ track: 1, end: 0.6 });
        expect(m.notes.find((n) => n.midi === 48)).toMatchObject({ track: 2, channel: 1, end: 1.2 });
    });

    it("เส้นห้องตาม time signature 3/4", () => {
        const m = parseMidi(
            midiFile(0, 480, [
                track([
                    [0, 0xff, 0x58, 4, 3, 2, 24, 8],
                    [0, 0x90, 60, 80],
                    [480 * 6, 0x80, 60, 0],
                ]),
            ])
        );
        expect(m.timeSignature).toEqual({ numerator: 3, denominator: 4 });
        expect(m.bars.slice(0, 3)).toEqual([0, 1.5, 3]);
    });

    it("โน้ตที่ไม่มีคำสั่งปล่อย จบตอนจบ track", () => {
        const m = parseMidi(midiFile(0, 480, [track([[0, 0x90, 60, 80], [960, 0xb0, 64, 0]])]));
        expect(m.notes[0].end).toBeCloseTo(1);
    });

    it("ไม่ใช่ไฟล์ MIDI = error ที่อ่านรู้เรื่อง", () => {
        expect(() => parseMidi(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]))).toThrow(MidiParseError);
    });
});
