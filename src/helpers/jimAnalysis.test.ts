import { ANALYSIS_SAMPLE_RATE, analyzeAudio, fftInPlace } from "./jimAnalysis";
import { describe, expect, it } from "vitest";

import { synthClicks } from "../test/synthAudio";

const beatTimes = (bpm: number, duration: number, start = 0.5): number[] => {
    const out: number[] = [];
    for (let t = start; t < duration - 0.2; t += 60 / bpm) out.push(t);
    return out;
};

const nearest = (arr: number[], t: number): number =>
    arr.reduce((best, x) => (Math.abs(x - t) < Math.abs(best - t) ? x : best), arr[0]);

describe("fftInPlace", () => {
    it("แปลงไซน์บริสุทธิ์แล้วได้ยอดที่ bin ถูกต้อง", () => {
        const n = 64;
        const re = new Float64Array(n);
        const im = new Float64Array(n);
        for (let i = 0; i < n; i++) re[i] = Math.sin((2 * Math.PI * 5 * i) / n);
        const bits = Math.log2(n);
        const rev = new Uint32Array(n).map((_, i) => {
            let r = 0;
            for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
            return r;
        });
        const cos = new Float64Array(n / 2).map((_, k) => Math.cos((2 * Math.PI * k) / n));
        const sin = new Float64Array(n / 2).map((_, k) => Math.sin((2 * Math.PI * k) / n));
        fftInPlace(re, im, { n, rev, cos, sin });
        const mags = Array.from({ length: n / 2 }, (_, k) => Math.hypot(re[k], im[k]));
        const peak = mags.indexOf(Math.max(...mags));
        expect(peak).toBe(5);
        expect(mags[5]).toBeCloseTo(n / 2, 5);
    });
});

describe("analyzeAudio", () => {
    it("จับ BPM ของคลิก 120 BPM ได้", () => {
        const duration = 20;
        const a = analyzeAudio(synthClicks(beatTimes(120, duration), duration), ANALYSIS_SAMPLE_RATE);
        expect(a.bpm).toBeGreaterThan(119);
        expect(a.bpm).toBeLessThan(121);
    });

    it("จับ BPM ที่ไม่ใช่ตัวกลม ๆ ได้ (137 BPM)", () => {
        const duration = 25;
        const a = analyzeAudio(synthClicks(beatTimes(137, duration), duration), ANALYSIS_SAMPLE_RATE);
        expect(Math.abs(a.bpm - 137)).toBeLessThan(1.5);
    });

    it("beat ตรงกับตำแหน่งคลิกจริง (คลาดไม่เกิน 20 ms)", () => {
        const duration = 20;
        const clicks = beatTimes(120, duration, 0.37);
        const a = analyzeAudio(synthClicks(clicks, duration, { noise: 0.02 }), ANALYSIS_SAMPLE_RATE);
        const inner = clicks.slice(2, -2);
        for (const t of inner) {
            expect(Math.abs(nearest(a.beats, t) - t)).toBeLessThan(0.02);
        }
    });

    it("beat ครอบคลุมตั้งแต่ต้นถึงท้ายเพลง และเรียงจากน้อยไปมาก", () => {
        const duration = 15;
        const a = analyzeAudio(synthClicks(beatTimes(100, duration, 3), duration), ANALYSIS_SAMPLE_RATE);
        expect(a.beats[0]).toBeLessThan(0.7);
        expect(a.beats[a.beats.length - 1]).toBeGreaterThan(duration - 0.7);
        for (let i = 1; i < a.beats.length; i++) expect(a.beats[i]).toBeGreaterThan(a.beats[i - 1]);
    });

    it("แยกย่านความถี่ได้: เสียงต่ำขึ้นที่ low, เสียงสูงขึ้นที่ high", () => {
        const duration = 6;
        const lowHit = analyzeAudio(synthClicks([1, 2, 3, 4], duration, { hz: 80, decay: 0.08 }), ANALYSIS_SAMPLE_RATE);
        const highHit = analyzeAudio(synthClicks([1, 2, 3, 4], duration, { hz: 6000 }), ANALYSIS_SAMPLE_RATE);
        const frame = Math.round(2 / lowHit.frameSec);
        const peakAround = (arr: Float32Array) => Math.max(...Array.from(arr.slice(frame - 3, frame + 4)));
        expect(peakAround(lowHit.low)).toBeGreaterThan(peakAround(lowHit.high));
        expect(peakAround(highHit.high)).toBeGreaterThan(peakAround(highHit.low));
    });
});
