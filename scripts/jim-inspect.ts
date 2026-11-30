/**
 * ตรวจ chart ของเพลงจริงนอกเบราว์เซอร์ — ใช้ตอนจูนตัวสร้างโน้ต
 *
 *   ffmpeg -i song.m4a -ac 1 -ar 22050 -f f32le song.f32
 *   npx vite-node scripts/jim-inspect.ts song.f32 [seedKey]
 *
 * พิมพ์ BPM, ความนิ่งของ beat และตารางรายช่วง (4 ห้อง): ความดัง/ความรัว/จำนวนโน้ต
 */
import { ANALYSIS_SAMPLE_RATE, analyzeAudio } from "../src/helpers/jimAnalysis";
import { computeBeatBusy, computeBeatEnergy, generateChart } from "../src/helpers/jimChart";

import { readFileSync } from "node:fs";

const [file, seedKey = "inspect"] = process.argv.slice(2);
if (!file) {
    console.error("usage: vite-node scripts/jim-inspect.ts <mono-22050-f32le file> [seedKey]");
    process.exit(1);
}

const buf = readFileSync(file);
const samples = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
const t0 = Date.now();
const a = analyzeAudio(samples, ANALYSIS_SAMPLE_RATE);
const ms = Date.now() - t0;

const diffs = a.beats.slice(1).map((b, i) => b - a.beats[i]);
const mean = diffs.reduce((s, d) => s + d, 0) / diffs.length;
const std = Math.sqrt(diffs.reduce((s, d) => s + (d - mean) ** 2, 0) / diffs.length);
console.log(`duration ${a.duration.toFixed(1)}s · analyze ${ms} ms`);
console.log(`BPM ${a.bpm.toFixed(2)} · beats ${a.beats.length} · beat interval ${(mean * 1000).toFixed(1)} ± ${(std * 1000).toFixed(1)} ms`);

const energy = computeBeatEnergy(a);
const busy = computeBeatBusy(a);
const charts = {
    easy: generateChart(a, "easy", seedKey),
    normal: generateChart(a, "normal", seedKey),
    hard: generateChart(a, "hard", seedKey),
};
for (const [d, c] of Object.entries(charts)) {
    const holds = c.notes.filter((n) => n.end !== undefined).length;
    const chords = c.notes.filter((n, i) => i > 0 && c.notes[i - 1].time === n.time).length;
    console.log(`${d.padEnd(6)} ${c.notes.length} notes · ${(c.notes.length / a.duration).toFixed(2)} nps · holds ${holds} · chords ${chords}`);
}

const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const bar = (v: number) => "█".repeat(Math.round(v * 10)).padEnd(10, "·");
console.log("\nsection        energy      busy        E  N  H   (notes/sec)");
const SPAN = 16;
for (let i = 0; i < a.beats.length; i += SPAN) {
    const from = a.beats[i];
    const to = a.beats[Math.min(a.beats.length - 1, i + SPAN)] ?? a.duration;
    if (to - from < 1) continue;
    const avg = (arr: number[]) => arr.slice(i, i + SPAN).reduce((s, v) => s + v, 0) / Math.min(SPAN, arr.length - i);
    const rate = (d: keyof typeof charts) =>
        (charts[d].notes.filter((n) => n.time >= from && n.time < to).length / (to - from)).toFixed(1).padStart(4);
    console.log(
        `${fmt(from)}-${fmt(to)}  ${bar(avg(energy))}  ${bar(avg(busy))}  ${rate("easy")} ${rate("normal")} ${rate("hard")}`
    );
}
