/**
 * พิมพ์โน้ตทีละตัวในช่วงเวลาที่กำหนด — ใช้ดูว่าแพทเทิร์นของท่อนหนึ่งออกมาหน้าตายังไง
 *
 *   npx vite-node scripts/jim-dump.ts song.f32 <seedKey> <from sec> <to sec> [easy|normal|hard] [lanes]
 *
 * ถ้ามี song.drums.f32 / song.vocals.f32 (แทร็กแยกจาก beat-server แปลงด้วย ffmpeg แบบเดียวกัน) จะใช้ด้วย
 * คอลัมน์ท้าย: D = แรงกลองตรงโน้ต, V = แรงเสียงร้อง
 */
import { ANALYSIS_SAMPLE_RATE, analyzeAudio, analyzeStem } from "../src/helpers/jimAnalysis";
import { existsSync } from "node:fs";
import { JimDifficulty, JimLaneCount } from "../src/types/jim";

import { generateChart } from "../src/helpers/jimChart";
import { readFileSync } from "node:fs";

const [file, seedKey, fromArg, toArg, diff = "normal", lanesArg = "4"] = process.argv.slice(2);
const read = (path: string) => {
    const buf = readFileSync(path);
    return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4));
};
const a = analyzeAudio(read(file), ANALYSIS_SAMPLE_RATE);
const stem = (name: string) => file.replace(/.f32$/, `.${name}.f32`);
if (existsSync(stem("drums"))) a.drums = analyzeStem(read(stem("drums")), ANALYSIS_SAMPLE_RATE, "drums");
if (existsSync(stem("vocals"))) a.vocals = analyzeStem(read(stem("vocals")), ANALYSIS_SAMPLE_RATE, "vocals");
console.log(`stems: drums ${a.drums ? "✓" : "—"} · vocals ${a.vocals ? "✓" : "—"}`);
const lanes = Number(lanesArg) as JimLaneCount;
const c = generateChart(a, diff as JimDifficulty, seedKey, lanes);
const from = Number(fromArg);
const to = Number(toArg);
const beat = 60 / a.bpm;
let prev = -1;
for (const n of c.notes) {
    if (n.time < from || n.time > to) continue;
    const row = Array.from({ length: lanes }, (_, l) => (l === n.lane ? (n.end ? "█" : "●") : "·")).join(" ");
    const f = Math.round(n.time / a.frameSec);
    const gap = prev < 0 ? "" : `${((n.time - prev) / beat).toFixed(2)}b`;
    console.log(
        `${n.time.toFixed(2).padStart(7)}  ${row}   gap ${gap.padStart(6)}` +
            (a.drums ? `  D${(a.drums.body ?? a.drums.onset)[f].toFixed(2)}` : "") +
            (a.vocals ? ` V${a.vocals.onset[f].toFixed(2)}` : "")
    );
    prev = n.time;
}
