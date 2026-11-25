import { ANALYSIS_SAMPLE_RATE, JimAnalysis, analyzeAudio, analyzeStem } from "./jimAnalysis";
import {
    DIFFICULTY_CONFIG,
    computeBeatBusy,
    computeBeatEnergy,
    estimateBarPhase,
    estimateDownbeatPhase,
    generateChart,
    hashSeed,
    mulberry32,
} from "./jimChart";
import { JIM_DIFFICULTIES, JIM_LANE_OPTIONS } from "../types/jim";
import { beforeAll, describe, expect, it } from "vitest";

import { synthClicks } from "../test/synthAudio";

const BPM = 120;
const DURATION = 30;

/** เพลงสังเคราะห์: กลองเบสทุก beat, ไฮแฮตทุกครึ่ง beat, สแนร์ beat 2/4 */
const synthSong = (): Float32Array => {
    const beat = 60 / BPM;
    const kicks: number[] = [];
    const hats: number[] = [];
    const snares: number[] = [];
    for (let i = 0, t = 1; t < DURATION - 0.5; i++, t += beat) {
        kicks.push(t);
        hats.push(t + beat / 2);
        if (i % 2 === 1) snares.push(t);
    }
    const out = synthClicks(kicks, DURATION, { hz: 70, decay: 0.08, amp: 0.7 });
    const hat = synthClicks(hats, DURATION, { hz: 7000, decay: 0.015, amp: 0.3 });
    const snare = synthClicks(snares, DURATION, { hz: 900, decay: 0.05, amp: 0.4, noise: 0.01 });
    for (let i = 0; i < out.length; i++) out[i] += hat[i] + snare[i];
    return out;
};

let analysis: JimAnalysis;

beforeAll(() => {
    analysis = analyzeAudio(synthSong(), ANALYSIS_SAMPLE_RATE);
});

describe("mulberry32", () => {
    it("seed เดียวกันได้ลำดับเดียวกัน", () => {
        const a = mulberry32(hashSeed("x"));
        const b = mulberry32(hashSeed("x"));
        expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    });
});

describe("generateChart", () => {
    it("สร้างซ้ำได้ chart เดิมทุกครั้ง", () => {
        const a = generateChart(analysis, "normal", "song-1");
        const b = generateChart(analysis, "normal", "song-1");
        expect(a.notes).toEqual(b.notes);
    });

    it("ยิ่งยากยิ่งมีโน้ตมาก", () => {
        const counts = JIM_DIFFICULTIES.map((d) => generateChart(analysis, d, "song-1").notes.length);
        expect(counts[0]).toBeGreaterThan(10);
        expect(counts[1]).toBeGreaterThan(counts[0]);
        expect(counts[2]).toBeGreaterThan(counts[1]);
    });

    it("โน้ตเรียงตามเวลา อยู่ในเพลง และ lane อยู่ในช่วง", () => {
        for (const d of JIM_DIFFICULTIES) {
            const { notes } = generateChart(analysis, d, "song-1");
            for (let i = 0; i < notes.length; i++) {
                const n = notes[i];
                expect(n.lane).toBeGreaterThanOrEqual(0);
                expect(n.lane).toBeLessThan(4);
                expect(n.time).toBeGreaterThanOrEqual(0);
                expect(n.time).toBeLessThanOrEqual(DURATION);
                if (i > 0) expect(n.time).toBeGreaterThanOrEqual(notes[i - 1].time);
            }
        }
    });

    it("โน้ตต่างเวลากันห่างกันไม่น้อยกว่าระยะขั้นต่ำของความยากนั้น", () => {
        for (const d of JIM_DIFFICULTIES) {
            const times = [...new Set(generateChart(analysis, d, "song-1").notes.map((n) => n.time))];
            for (let i = 1; i < times.length; i++) {
                expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(DIFFICULTY_CONFIG[d].minGap - 1e-6);
            }
        }
    });

    it("โน้ตวางบนเสียงจริง (ใกล้กลอง/ไฮแฮตไม่เกิน 30 ms)", () => {
        const beat = 60 / BPM;
        const { notes } = generateChart(analysis, "hard", "song-1");
        for (const n of notes) {
            const sinceFirst = (n.time - 1) / (beat / 2);
            expect(Math.abs(sinceFirst - Math.round(sinceFirst)) * (beat / 2)).toBeLessThan(0.03);
        }
    });

    it("ไม่มีโน้ตเลยในช่วงเงียบก่อนเพลงเริ่ม", () => {
        const { notes } = generateChart(analysis, "hard", "song-1");
        expect(notes[0].time).toBeGreaterThan(0.9);
    });

    it("ไม่มีโน้ตเดียวกันซ้อน lane เดียวกัน และไม่มีโน้ตอื่นแทรกระหว่างโน้ตค้าง", () => {
        for (const d of JIM_DIFFICULTIES) {
            const { notes } = generateChart(analysis, d, "song-1");
            const seen = new Set(notes.map((n) => `${n.time}:${n.lane}`));
            expect(seen.size).toBe(notes.length);
            for (const h of notes.filter((n) => n.end !== undefined)) {
                expect(h.end!).toBeGreaterThan(h.time);
                const inside = notes.filter((n) => n !== h && n.time >= h.time && n.time <= h.end!);
                expect(inside).toEqual([]);
            }
        }
    });

    it("เพลงที่มีเสียงลากยาวมีโน้ตค้าง", () => {
        // คลิกทุก 2 วินาที ตามด้วยเสียงยาว ~1.5 วินาที
        const sr = ANALYSIS_SAMPLE_RATE;
        const dur = 30;
        const samples = new Float32Array(dur * sr);
        for (let t = 1; t < dur - 2; t += 2) {
            const s = Math.round(t * sr);
            for (let i = 0; i < 1.6 * sr; i++) {
                const env = i < 0.01 * sr ? i / (0.01 * sr) : 1;
                samples[s + i] = 0.5 * env * Math.sin((2 * Math.PI * 440 * i) / sr);
            }
        }
        const a = analyzeAudio(samples, sr);
        const { notes } = generateChart(a, "easy", "pad");
        expect(notes.some((n) => n.end !== undefined)).toBe(true);
    });

    it("5K / 6K ใช้ครบทุก lane และ lane อยู่ในช่วง", () => {
        for (const k of JIM_LANE_OPTIONS) {
            const chart = generateChart(analysis, "hard", "song-1", k);
            expect(chart.lanes).toBe(k);
            const used = new Set(chart.notes.map((n) => n.lane));
            expect(Math.max(...used)).toBeLessThan(k);
            expect(used.size).toBe(k);
        }
    });

    it("4K ได้ chart เดิมไม่ว่าจะส่ง lanes = 4 หรือไม่ส่ง", () => {
        expect(generateChart(analysis, "normal", "s", 4).notes).toEqual(generateChart(analysis, "normal", "s").notes);
    });
});

describe("ท่อนฮุค", () => {
    /** 0–20 วิ: verse เบา (กลองเบสอย่างเดียว) · 20–40 วิ: ฮุคดัง (กลอง+ไฮแฮต+สแนร์ ถี่) · 40–55 วิ: verse */
    const synthSections = (): Float32Array => {
        const beat = 60 / BPM;
        const dur = 55;
        const isHook = (t: number) => t >= 20 && t < 40;
        const kicks: number[] = [];
        const hookHits: number[] = [];
        const verseHats: number[] = [];
        for (let t = 0.5; t < dur - 0.5; t += beat) {
            kicks.push(t);
            if (isHook(t)) {
                for (let k = 1; k < 4; k++) hookHits.push(t + (k * beat) / 4);
            } else {
                verseHats.push(t + beat / 2);
            }
        }
        const out = synthClicks(kicks, dur, { hz: 70, decay: 0.08, amp: 0.35 });
        const hook = synthClicks(hookHits, dur, { hz: 5000, decay: 0.03, amp: 0.6, noise: 0 });
        const hats = synthClicks(verseHats, dur, { hz: 7000, decay: 0.015, amp: 0.12 });
        for (let i = 0; i < out.length; i++) {
            const t = i / 22050;
            out[i] = (isHook(t) ? out[i] * 2 : out[i]) + hook[i] + hats[i];
        }
        return out;
    };

    it("ความเข้มท่อนฮุคสูงกว่า verse ชัดเจน", () => {
        const a = analyzeAudio(synthSections(), 22050);
        const e = computeBeatEnergy(a);
        const avg = (from: number, to: number) => {
            const idx = a.beats.map((b, i) => [b, i] as const).filter(([b]) => b >= from && b < to);
            return idx.reduce((s, [, i]) => s + e[i], 0) / idx.length;
        };
        expect(avg(24, 36)).toBeGreaterThan(0.8);
        expect(avg(4, 16)).toBeLessThan(0.3);
    });

    it("ท่อนฮุคได้โน้ตถี่กว่า verse และโน้ตคู่อยู่ในฮุค", () => {
        const a = analyzeAudio(synthSections(), 22050);
        for (const d of ["normal", "hard"] as const) {
            const { notes } = generateChart(a, d, "sections");
            const rate = (from: number, to: number) =>
                notes.filter((n) => n.time >= from && n.time < to).length / (to - from);
            // 1.3 ไม่ใช่มากกว่านี้ เพราะ verse ในเพลงสังเคราะห์มีไฮแฮตทุกครึ่ง beat (นับเป็น "รัว" ได้โบนัสด้วย)
            expect(rate(22, 38)).toBeGreaterThan(rate(3, 18) * 1.3);
            // ท่อน verse ต้องยังมีโน้ตพอเล่นได้ ไม่ใช่ถูกฮุคแย่งไปหมด
            expect(rate(3, 18)).toBeGreaterThan(DIFFICULTY_CONFIG[d].nps * 0.4);
            expect(rate(42, 54)).toBeGreaterThan(DIFFICULTY_CONFIG[d].nps * 0.4);
            const chordTimes = notes.filter((n, i) => i > 0 && notes[i - 1].time === n.time).map((n) => n.time);
            expect(chordTimes.length).toBeGreaterThan(0);
            for (const t of chordTimes) expect(t >= 19 && t < 41).toBe(true);
        }
    });

    it("ไม่มีช่วง 4 วินาทีไหนที่มีดนตรีแต่ไม่มีโน้ตเลย (ทุกความยาก)", () => {
        const a = analyzeAudio(synthSections(), 22050);
        for (const d of JIM_DIFFICULTIES) {
            const { notes } = generateChart(a, d, "sections");
            for (let t = 1; t + 4 <= 54; t += 2) {
                expect(notes.some((n) => n.time >= t && n.time < t + 4), `${d} @ ${t}s`).toBe(true);
            }
        }
    });

    it("ท่อนเบามาก (เสียงอ่อนกว่าฮุคหลายเท่า) ก็ยังได้โน้ต", () => {
        const beat = 60 / BPM;
        const dur = 40;
        const soft: number[] = [];
        const loud: number[] = [];
        for (let t = 0.5; t < dur - 0.5; t += beat) (t < 20 ? soft : loud).push(t, t + beat / 2);
        const s1 = synthClicks(soft, dur, { hz: 600, decay: 0.05, amp: 0.05 });
        const s2 = synthClicks(loud, dur, { hz: 2000, decay: 0.04, amp: 0.8, noise: 0.005 });
        for (let i = 0; i < s1.length; i++) s1[i] += s2[i];
        const a = analyzeAudio(s1, 22050);
        const { notes } = generateChart(a, "normal", "soft");
        expect(notes.filter((n) => n.time < 19).length).toBeGreaterThan(15);
    });
});

describe("ท่อนร้องรัว", () => {
    /** ความดังพอ ๆ กันทั้งเพลง: 0–20 วิ เสียงกลางทุกครึ่ง beat · 20–40 วิ เสียงกลางทุกเสี้ยว beat (รัว) */
    const synthRapid = (): Float32Array => {
        const beat = 60 / BPM;
        const dur = 40;
        const kicks: number[] = [];
        const syllables: number[] = [];
        for (let t = 0.5; t < dur - 0.5; t += beat) {
            kicks.push(t);
            const step = t >= 20 ? 4 : 2;
            for (let k = 0; k < step; k++) syllables.push(t + (k * beat) / step);
        }
        const out = synthClicks(kicks, dur, { hz: 70, decay: 0.08, amp: 0.4 });
        const voice = synthClicks(syllables, dur, { hz: 900, decay: 0.025, amp: 0.3 });
        for (let i = 0; i < out.length; i++) out[i] += voice[i];
        return out;
    };

    it("วัดความรัวได้: ท่อนรัวสูง ท่อนปกติต่ำ", () => {
        const a = analyzeAudio(synthRapid(), 22050);
        const busy = computeBeatBusy(a);
        const avg = (from: number, to: number) => {
            const idx = a.beats.map((b, i) => [b, i] as const).filter(([b]) => b >= from && b < to);
            return idx.reduce((sum, [, i]) => sum + busy[i], 0) / idx.length;
        };
        expect(avg(23, 37)).toBeGreaterThan(0.7);
        expect(avg(3, 17)).toBeLessThan(0.3);
    });

    it("ท่อนร้องรัวได้โน้ตถี่กว่า และ Normal มีโน้ตซอยถี่เฉพาะท่อนรัว", () => {
        const a = analyzeAudio(synthRapid(), 22050);
        for (const d of ["normal", "hard"] as const) {
            const { notes } = generateChart(a, d, "rapid");
            const rate = (from: number, to: number) =>
                notes.filter((n) => n.time >= from && n.time < to).length / (to - from);
            expect(rate(22, 38), d).toBeGreaterThan(rate(3, 18) * 1.6);
        }
        const beat = 60 / BPM;
        const { notes } = generateChart(a, "normal", "rapid");
        const isSixteenth = (t: number) => {
            const q = ((t - 0.5) / (beat / 4)) % 2;
            return Math.abs(q - 1) < 0.15;
        };
        const fast = notes.filter((n) => isSixteenth(n.time));
        expect(fast.length).toBeGreaterThan(0);
        expect(fast.every((n) => n.time > 18)).toBe(true);
    });

    /** หาช่วงที่โน้ตเดี่ยว ≥ n ตัวติดกันสลับไปมาระหว่าง 2 ช่องติดกัน (รัวสลับ 2 ช่อง) */
    const trillsOf = (notes: { time: number; lane: number }[], n: number): number[] => {
        const single = notes.filter(
            (x, i) => notes[i - 1]?.time !== x.time && notes[i + 1]?.time !== x.time
        );
        const starts: number[] = [];
        for (let i = 0; i + n <= single.length; i++) {
            const run = single.slice(i, i + n);
            const lanes = new Set(run.map((x) => x.lane));
            const [p, q] = [...lanes];
            const alternates = run.every((x, k) => k === 0 || x.lane !== run[k - 1].lane);
            if (lanes.size === 2 && Math.abs(p - q) === 1 && alternates) starts.push(run[0].time);
        }
        return starts;
    };

    it("ท่อนรัวมีช่วงรัวสลับ 2 ช่อง (Normal/Hard) แต่ท่อนปกติไม่มี", () => {
        const a = analyzeAudio(synthRapid(), 22050);
        for (const d of ["normal", "hard"] as const) {
            const { notes } = generateChart(a, d, "rapid");
            const trills = trillsOf(notes, 4);
            expect(trills.length, d).toBeGreaterThan(0);
            expect(trills.every((t) => t > 18), d).toBe(true);
        }
    });

    it("Easy ไม่มีช่วงรัว", () => {
        const a = analyzeAudio(synthRapid(), 22050);
        const { notes } = generateChart(a, "easy", "rapid");
        const beat = 60 / BPM;
        for (let i = 1; i < notes.length; i++) {
            if (notes[i].time === notes[i - 1].time) continue;
            expect(notes[i].time - notes[i - 1].time).toBeGreaterThan(beat * 0.45);
        }
    });
});

describe("estimateDownbeatPhase", () => {
    it("ต้นห้องคือ beat ที่กลองหนักสุด", () => {
        const beat = 60 / BPM;
        const dur = 20;
        const heavy: number[] = [];
        const light: number[] = [];
        for (let i = 0, t = 0.5; t < dur - 0.5; i++, t += beat) (i % 4 === 1 ? heavy : light).push(t);
        const out = synthClicks(heavy, dur, { hz: 60, decay: 0.12, amp: 0.9 });
        const soft = synthClicks(light, dur, { hz: 60, decay: 0.05, amp: 0.25 });
        for (let i = 0; i < out.length; i++) out[i] += soft[i];
        const a = analyzeAudio(out, 22050);
        const phase = estimateDownbeatPhase(a);
        // beat แรกที่ระบบจับได้อาจไม่ใช่เสียงแรก — เทียบด้วยเวลาแทน
        const downbeats = a.beats.filter((_, i) => i % 4 === phase);
        const nearHeavy = downbeats.filter((b) => heavy.some((h) => Math.abs(h - b) < 0.05)).length;
        expect(nearHeavy / downbeats.length).toBeGreaterThan(0.8);
    });
});

describe("estimateBarPhase", () => {
    const beats = Array.from({ length: 32 }, (_, i) => 1 + i * 0.5);

    it("picks the beat slot where notes (and chords) land most often", () => {
        // ต้นห้องอยู่ที่ beat ลำดับ 2, 6, 10, ... — มีโน้ตคู่ ส่วน beat อื่นมีโน้ตเดี่ยวบ้าง
        const notes = beats.flatMap((b, i) =>
            i % 4 === 2
                ? [
                      { time: b, lane: 0 },
                      { time: b + 0.01, lane: 3 },
                  ]
                : i % 2 === 0
                  ? [{ time: b, lane: 1 }]
                  : []
        );
        expect(estimateBarPhase(beats, notes)).toBe(2);
    });

    it("falls back to 0 when there are no notes", () => {
        expect(estimateBarPhase(beats, [])).toBe(0);
    });
});

describe("แทร็กแยกจาก beat-server", () => {
    const beat = 60 / BPM;
    const dur = 40;
    const sum = (...tracks: Float32Array[]) => {
        const out = new Float32Array(tracks[0].length);
        for (const t of tracks) for (let i = 0; i < out.length; i++) out[i] += t[i];
        return out;
    };
    /** beat ที่ i ของเพลง (เริ่ม 0.5 วิ) */
    const beatAt = (i: number) => 0.5 + i * beat;

    /**
     * กลอง: กระเดื่องทุก beat + สแนร์ beat 2/4 ทั้งเพลง และฟิลสแนร์เขบ็ต 2 ชั้น 2 beat ที่ beat 38–39 (19.5–20.5 วิ)
     * เสียงร้อง: ร้อง A ซ้ำ 4 พยางค์ (เขบ็ต 1 ชั้น) ที่ 30.5 วิ · ที่เหลือร้องโน้ตไล่ขึ้นลงไม่ซ้ำกัน
     */
    const FILL_FROM = beatAt(38);
    const REPEAT_FROM = beatAt(60);
    const build = () => {
        const kicks: number[] = [];
        const snares: number[] = [];
        for (let i = 0; beatAt(i) < dur - 0.5; i++) {
            kicks.push(beatAt(i));
            if (i % 2 === 1) snares.push(beatAt(i));
        }
        const fill: number[] = [];
        for (let k = 0; k < 8; k++) fill.push(FILL_FROM + (k * beat) / 4);
        const drums = sum(
            synthClicks(kicks, dur, { hz: 60, decay: 0.08, amp: 0.6 }),
            synthClicks(snares, dur, { hz: 220, decay: 0.04, amp: 0.5 }),
            synthClicks(fill, dur, { hz: 180, decay: 0.03, amp: 0.7 })
        );

        // เสียงร้อง: พยางค์ทุกครึ่ง beat โน้ตไล่ไปเรื่อย ๆ (ไม่มี A) ยกเว้นช่วงย้ำที่ร้อง A ซ้ำ
        const scale = [262, 294, 330, 349, 392, 494, 523];
        const voice = new Float32Array(drums.length);
        let n = 0;
        for (let t = beatAt(8); t < dur - 1; t += beat / 2, n++) {
            const repeating = t >= REPEAT_FROM - 1e-6 && t < REPEAT_FROM + 2 * beat - 1e-6;
            const hz = repeating ? 440 : scale[(n * 3) % scale.length];
            const tone = synthClicks([t], dur, { hz, decay: 0.09, amp: 0.35 });
            for (let i = 0; i < voice.length; i++) voice[i] += tone[i];
        }
        const a = analyzeAudio(sum(drums, voice), ANALYSIS_SAMPLE_RATE);
        a.drums = analyzeStem(drums, ANALYSIS_SAMPLE_RATE, "drums");
        a.vocals = analyzeStem(voice, ANALYSIS_SAMPLE_RATE, "vocals");
        return a;
    };
    let a: JimAnalysis;
    beforeAll(() => {
        a = build();
    });

    it("ช่วงรัวเกิดเฉพาะตรงฟิลกลอง (Normal/Hard) และ Easy ไม่มี", () => {
        for (const d of ["normal", "hard"] as const) {
            const { patterns } = generateChart(a, d, "stems");
            expect(patterns?.fromStems).toBe(true);
            expect(patterns!.bursts.length, d).toBeGreaterThan(0);
            for (const [from, to] of patterns!.bursts) {
                expect(from, d).toBeGreaterThan(FILL_FROM - 0.1);
                expect(to, d).toBeLessThan(FILL_FROM + 2 * beat + 0.1);
            }
        }
        expect(generateChart(a, "easy", "stems").patterns!.bursts).toEqual([]);
    });

    it("กลองตีแน่นทั้งท่อน (จังหวะปกติของเพลง) ไม่นับเป็นฟิล", () => {
        const hits: number[] = [];
        for (let t = 0.5; t < dur - 0.5; t += beat / 4) hits.push(t);
        const drums = synthClicks(hits, dur, { hz: 180, decay: 0.03, amp: 0.7 });
        const dense = analyzeAudio(drums, ANALYSIS_SAMPLE_RATE);
        dense.drums = analyzeStem(drums, ANALYSIS_SAMPLE_RATE, "drums");
        const { patterns } = generateChart(dense, "hard", "dense");
        // ฟิลได้แค่ช่วงต้นเพลงที่ยังไม่มี "จังหวะก่อนหน้า" ให้เทียบ
        expect(patterns!.bursts.every(([from]) => from < 5)).toBe(true);
    });

    it("ร้องโน้ตเดิมซ้ำ → โน้ตย้ำช่องเดียวกันตรงช่วงนั้น", () => {
        for (const d of ["normal", "hard"] as const) {
            const chart = generateChart(a, d, "stems");
            const repeats = chart.patterns!.repeats;
            const hit = repeats.find(([from]) => Math.abs(from - REPEAT_FROM) < 0.15);
            expect(hit, `${d}: ${JSON.stringify(repeats)}`).toBeDefined();
            const [from, to] = hit!;
            const inside = chart.notes.filter((n) => n.time >= from - 1e-6 && n.time <= to + 1e-6);
            expect(inside.length, d).toBeGreaterThanOrEqual(3);
            expect(new Set(inside.map((n) => n.lane)).size, d).toBe(1);
        }
    });

    it("ไม่มีแทร็กแยก → ใช้วิธีเดิม (เดาจากเพลงผสม)", () => {
        const { drums: _d, vocals: _v, ...mixOnly } = a;
        void _d;
        void _v;
        expect(generateChart(mixOnly, "normal", "stems").patterns!.fromStems).toBe(false);
    });
});
