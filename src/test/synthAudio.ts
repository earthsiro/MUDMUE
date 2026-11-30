import { ANALYSIS_SAMPLE_RATE } from "../helpers/jimAnalysis";

/** เสียงคลิกสังเคราะห์: ไซน์ความถี่ `hz` สั้น ๆ ที่ค่อย ๆ เบาลง วางตามเวลาที่ให้ */
export const synthClicks = (
    times: number[],
    duration: number,
    opts: { hz?: number; amp?: number; decay?: number; noise?: number } = {}
): Float32Array => {
    const { hz = 1000, amp = 0.8, decay = 0.03, noise = 0 } = opts;
    const sr = ANALYSIS_SAMPLE_RATE;
    const out = new Float32Array(Math.ceil(duration * sr));
    // noise แบบ deterministic
    let seed = 12345;
    const rand = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff - 0.5;
    };
    if (noise > 0) for (let i = 0; i < out.length; i++) out[i] = rand() * noise;
    for (const t of times) {
        const start = Math.round(t * sr);
        const len = Math.round(decay * 4 * sr);
        for (let i = 0; i < len && start + i < out.length; i++) {
            const env = Math.exp(-i / (decay * sr));
            out[start + i] += amp * env * Math.sin((2 * Math.PI * hz * i) / sr);
        }
    }
    return out;
};
