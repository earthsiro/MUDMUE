/**
 * วิเคราะห์เสียงเพลงสำหรับ MUDMUE Jim — หาจุดที่เสียงเริ่ม (onset), ความเร็วเพลง (BPM)
 * และตำแหน่งจังหวะ (beat) ทั้งเพลง
 *
 * เป็น pure function ล้วน รันใน Web Worker ได้ และเทสบน node ได้
 *
 * ขั้นตอน:
 * 1. STFT (Hann 1024, hop 256 ที่ 22050 Hz ≈ 11.6 ms ต่อเฟรม) → สเปกตรัมแบบ log
 * 2. spectral flux แยก 3 ย่าน (ต่ำ < 200 Hz, กลาง < 2 kHz, สูง) → ใช้ทั้งหาโน้ตและเลือก lane
 * 3. autocorrelation ของ onset envelope + น้ำหนักรอบ 120 BPM → BPM
 * 4. dynamic programming beat tracker (Ellis 2007 แบบเดียวกับ librosa) → beat ทั้งเพลง
 *    ตามเพลงที่จังหวะแกว่งนิดหน่อยได้ ไม่ใช่ grid ตายตัว
 * 5. (ถ้ามี) แทร็กแยกจาก beat-server — กลอง: onset ของกลองล้วน · เสียงร้อง: onset + chroma
 *    (ความเข้มของ 12 ตัวโน้ต) ไว้ดูว่าร้องคำ/โน้ตเดิมซ้ำไหม · ใช้ frame เดียวกับเพลงหลักทุกประการ
 */

export const ANALYSIS_SAMPLE_RATE = 22050;
const FFT_SIZE = 1024;
const HOP = 256;
/** log(1 + γ·|X|) — บีบช่วงความดัง ให้เสียงเบามีส่วนกับ flux ด้วย */
const LOG_GAMMA = 100;
const LOW_MAX_HZ = 200;
const MID_MAX_HZ = 2000;
const MIN_BPM = 60;
const MAX_BPM = 210;
const BEAT_TIGHTNESS = 100;

export interface JimAnalysis {
    duration: number;
    /** วินาทีต่อเฟรม — เฟรม i อยู่ที่เวลา i * frameSec (กึ่งกลางหน้าต่าง) */
    frameSec: number;
    /** onset strength รวม ปรับให้ percentile 95 = 1 */
    onset: Float32Array;
    low: Float32Array;
    mid: Float32Array;
    high: Float32Array;
    /** ความดังต่อเฟรม ปรับให้ค่าสูงสุด = 1 */
    rms: Float32Array;
    bpm: number;
    /** เวลาของ beat ครอบคลุมทั้งเพลง (วินาที) */
    beats: number[];
    /** แทร็กกลองล้วน (ไม่มี = server ยังไม่ได้แยกเสียง) */
    drums?: JimStemFeatures;
    /** แทร็กเสียงร้องล้วน — มี chroma */
    vocals?: JimStemFeatures;
}

/** ลักษณะของแทร็กแยกหนึ่งแทร็ก — index ตรงกับเฟรมของเพลงหลัก */
export interface JimStemFeatures {
    /** onset strength ของแทร็กนี้ ปรับให้ percentile 95 = 1 */
    onset: Float32Array;
    /** ความดังต่อเฟรม ปรับให้ค่าสูงสุดของแทร็ก = 1 */
    rms: Float32Array;
    /** onset ย่านต่ำ+กลางเท่านั้น (กระเดื่อง/สแนร์/ทอม ไม่รวมไฮแฮต/ฉาบ) percentile 95 = 1 — มีเฉพาะกลอง */
    body?: Float32Array;
    /** 12 ค่าต่อเฟรม (C, C#, … B) — มีเฉพาะเสียงร้อง */
    chroma?: Float32Array;
}

export const CHROMA_BINS = 12;
/** ย่านที่ใช้ทำ chroma — เสียงพื้นฐานของคนร้อง + ฮาร์มอนิกต้น ๆ */
const CHROMA_MIN_HZ = 80;
const CHROMA_MAX_HZ = 1600;

/* ------------------------------------------------------------------ */
/* FFT                                                                */
/* ------------------------------------------------------------------ */

interface FftTables {
    n: number;
    rev: Uint32Array;
    cos: Float64Array;
    sin: Float64Array;
}

const makeFftTables = (n: number): FftTables => {
    const bits = Math.log2(n);
    const rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
        let r = 0;
        for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
        rev[i] = r;
    }
    const cos = new Float64Array(n / 2);
    const sin = new Float64Array(n / 2);
    for (let k = 0; k < n / 2; k++) {
        cos[k] = Math.cos((2 * Math.PI * k) / n);
        sin[k] = Math.sin((2 * Math.PI * k) / n);
    }
    return { n, rev, cos, sin };
};

/** radix-2 FFT แบบ in-place */
export const fftInPlace = (re: Float64Array, im: Float64Array, t: FftTables): void => {
    const { n, rev, cos, sin } = t;
    for (let i = 0; i < n; i++) {
        const j = rev[i];
        if (j > i) {
            let tmp = re[i];
            re[i] = re[j];
            re[j] = tmp;
            tmp = im[i];
            im[i] = im[j];
            im[j] = tmp;
        }
    }
    for (let size = 2; size <= n; size <<= 1) {
        const half = size >> 1;
        const step = n / size;
        for (let start = 0; start < n; start += size) {
            for (let k = 0; k < half; k++) {
                const wr = cos[k * step];
                const wi = -sin[k * step];
                const a = start + k;
                const b = a + half;
                const tr = wr * re[b] - wi * im[b];
                const ti = wr * im[b] + wi * re[b];
                re[b] = re[a] - tr;
                im[b] = im[a] - ti;
                re[a] += tr;
                im[a] += ti;
            }
        }
    }
};

/* ------------------------------------------------------------------ */
/* Utilities                                                          */
/* ------------------------------------------------------------------ */

const percentile = (arr: ArrayLike<number>, p: number): number => {
    const sorted = Float64Array.from(arr).sort();
    if (sorted.length === 0) return 0;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.round((p / 100) * (sorted.length - 1))));
    return sorted[idx];
};

const normalizeBy = (arr: Float32Array, divisor: number): Float32Array => {
    const d = divisor > 1e-9 ? divisor : 1;
    for (let i = 0; i < arr.length; i++) arr[i] /= d;
    return arr;
};

/* ------------------------------------------------------------------ */
/* Onset envelopes                                                    */
/* ------------------------------------------------------------------ */

interface Envelopes {
    onset: Float32Array;
    low: Float32Array;
    mid: Float32Array;
    high: Float32Array;
    rms: Float32Array;
    chroma?: Float32Array;
}

export const computeEnvelopes = (samples: Float32Array, sampleRate: number, withChroma = false): Envelopes => {
    const tables = makeFftTables(FFT_SIZE);
    const nFrames = Math.floor(samples.length / HOP) + 1;
    const bins = FFT_SIZE / 2 + 1;
    const binHz = sampleRate / FFT_SIZE;
    const lowMaxBin = Math.max(2, Math.round(LOW_MAX_HZ / binHz));
    const midMaxBin = Math.max(lowMaxBin + 1, Math.round(MID_MAX_HZ / binHz));

    const window = new Float64Array(FFT_SIZE);
    for (let i = 0; i < FFT_SIZE; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT_SIZE);
    const magScale = LOG_GAMMA / (FFT_SIZE / 2);

    const re = new Float64Array(FFT_SIZE);
    const im = new Float64Array(FFT_SIZE);
    let prev = new Float64Array(bins);
    let cur = new Float64Array(bins);

    const low = new Float32Array(nFrames);
    const mid = new Float32Array(nFrames);
    const high = new Float32Array(nFrames);
    const rms = new Float32Array(nFrames);
    const half = FFT_SIZE / 2;

    /* bin → ตัวโน้ต (0 = C) สำหรับ chroma; -1 = นอกย่าน */
    const chroma = withChroma ? new Float32Array(nFrames * CHROMA_BINS) : undefined;
    const pitchClass = new Int8Array(bins).fill(-1);
    if (chroma) {
        for (let k = 1; k < bins; k++) {
            const hz = k * binHz;
            if (hz < CHROMA_MIN_HZ || hz > CHROMA_MAX_HZ) continue;
            const midi = 69 + 12 * Math.log2(hz / 440);
            pitchClass[k] = ((Math.round(midi) % 12) + 12) % 12;
        }
    }

    for (let f = 0; f < nFrames; f++) {
        // เฟรมแบบ centered — ตัวอย่างนอกช่วงถือเป็น 0
        const offset = f * HOP - half;
        let energy = 0;
        for (let i = 0; i < FFT_SIZE; i++) {
            const idx = offset + i;
            const x = idx >= 0 && idx < samples.length ? samples[idx] : 0;
            energy += x * x;
            re[i] = x * window[i];
            im[i] = 0;
        }
        rms[f] = Math.sqrt(energy / FFT_SIZE);
        fftInPlace(re, im, tables);

        let l = 0;
        let m = 0;
        let h = 0;
        for (let k = 1; k < bins; k++) {
            const mag = Math.log1p(magScale * Math.hypot(re[k], im[k]));
            cur[k] = mag;
            if (chroma && pitchClass[k] >= 0) chroma[f * CHROMA_BINS + pitchClass[k]] += mag;
            if (f === 0) continue;
            const d = mag - prev[k];
            if (d <= 0) continue;
            if (k <= lowMaxBin) l += d;
            else if (k <= midMaxBin) m += d;
            else h += d;
        }
        low[f] = l;
        mid[f] = m;
        high[f] = h;
        const swap = prev;
        prev = cur;
        cur = swap;
    }

    // แต่ละย่านมีจำนวน bin ต่างกันมาก → ปรับแยกกันให้แต่ละย่านมีน้ำหนักเท่ากัน
    normalizeBy(low, percentile(low, 95));
    normalizeBy(mid, percentile(mid, 95));
    normalizeBy(high, percentile(high, 95));

    const onset = new Float32Array(nFrames);
    for (let f = 0; f < nFrames; f++) onset[f] = (low[f] + mid[f] + high[f]) / 3;
    normalizeBy(onset, percentile(onset, 95));

    let rmsMax = 0;
    for (let f = 0; f < nFrames; f++) if (rms[f] > rmsMax) rmsMax = rms[f];
    normalizeBy(rms, rmsMax);

    return { onset, low, mid, high, rms, chroma };
};

/** ลักษณะของแทร็กแยก — ต้องเป็น mono ที่ sample rate เดียวกับเพลงหลัก */
export const analyzeStem = (samples: Float32Array, sampleRate: number, kind: "drums" | "vocals"): JimStemFeatures => {
    const env = computeEnvelopes(samples, sampleRate, kind === "vocals");
    if (kind === "vocals") return { onset: env.onset, rms: env.rms, chroma: env.chroma };
    // ไฮแฮต/ฉาบเคาะถี่ทุกเพลงแต่ไม่ใช่ "ฟิล" — วัดความหนักของกลองจากย่านต่ำ+กลางเท่านั้น
    const body = new Float32Array(env.low.length);
    for (let f = 0; f < body.length; f++) body[f] = (env.low[f] + env.mid[f]) / 2;
    normalizeBy(body, percentile(body, 95));
    return { onset: env.onset, rms: env.rms, body };
};

/* ------------------------------------------------------------------ */
/* Tempo                                                              */
/* ------------------------------------------------------------------ */

const autocorr = (env: Float64Array, lag: number): number => {
    let sum = 0;
    const n = env.length - lag;
    for (let i = 0; i < n; i++) sum += env[i] * env[i + lag];
    return n > 0 ? sum / n : 0;
};

/** หาจุดยอดแบบทศนิยมจากสามจุดรอบยอด */
const parabolicOffset = (a: number, b: number, c: number): number => {
    const denom = a - 2 * b + c;
    if (Math.abs(denom) < 1e-12) return 0;
    const p = (0.5 * (a - c)) / denom;
    return Math.max(-0.5, Math.min(0.5, p));
};

/** คืนคาบของ beat เป็นจำนวนเฟรม (ทศนิยม) */
export const estimatePeriod = (onset: Float32Array, frameSec: number): number => {
    let mean = 0;
    for (let i = 0; i < onset.length; i++) mean += onset[i];
    mean /= Math.max(1, onset.length);
    const env = new Float64Array(onset.length);
    for (let i = 0; i < onset.length; i++) env[i] = onset[i] - mean;

    const minLag = Math.max(2, Math.floor(60 / MAX_BPM / frameSec));
    const maxLag = Math.ceil(60 / MIN_BPM / frameSec);
    const ac = new Float64Array(maxLag + 2);
    for (let lag = minLag - 1; lag <= maxLag + 1; lag++) ac[lag] = autocorr(env, lag);

    let best = minLag;
    let bestScore = -Infinity;
    for (let lag = minLag; lag <= maxLag; lag++) {
        // ตัดเฉพาะยอด แล้วถ่วงน้ำหนักแบบ log-gaussian รอบ 120 BPM (กันเลือกช้า/เร็วไปหนึ่ง octave)
        if (ac[lag] < ac[lag - 1] || ac[lag] < ac[lag + 1]) continue;
        const bpm = 60 / (lag * frameSec);
        const w = Math.exp(-0.5 * (Math.log2(bpm / 120) / 0.9) ** 2);
        const score = ac[lag] * w;
        if (score > bestScore) {
            bestScore = score;
            best = lag;
        }
    }
    let period = best + parabolicOffset(ac[best - 1], ac[best], ac[best + 1]);

    // ละเอียดขึ้น: หายอดที่ ~4 เท่าของคาบ แล้วหารกลับ (ความคลาดเคลื่อนลดลง 4 เท่า)
    for (const mult of [4, 2]) {
        const center = Math.round(period * mult);
        if (center + 4 >= env.length / 2) continue;
        let peak = center;
        let peakVal = -Infinity;
        for (let lag = center - 3; lag <= center + 3; lag++) {
            const v = autocorr(env, lag);
            if (v > peakVal) {
                peakVal = v;
                peak = lag;
            }
        }
        const refined =
            (peak + parabolicOffset(autocorr(env, peak - 1), peakVal, autocorr(env, peak + 1))) / mult;
        if (Math.abs(refined - period) < 0.75) period = refined;
        break;
    }
    return period;
};

/* ------------------------------------------------------------------ */
/* Beat tracking (dynamic programming)                                */
/* ------------------------------------------------------------------ */

/** คืนเฟรมของ beat (เรียงจากน้อยไปมาก) */
export const trackBeats = (onset: Float32Array, period: number): number[] => {
    const n = onset.length;
    if (n === 0 || period <= 0) return [];

    let mean = 0;
    for (let i = 0; i < n; i++) mean += onset[i];
    mean /= n;
    let variance = 0;
    for (let i = 0; i < n; i++) variance += (onset[i] - mean) ** 2;
    const std = Math.sqrt(variance / n) || 1;

    const local = new Float64Array(n);
    for (let i = 0; i < n; i++) local[i] = onset[i] / std;

    const cum = new Float64Array(n);
    const back = new Int32Array(n).fill(-1);
    const lo = Math.max(1, Math.round(period / 2));
    const hi = Math.round(period * 2);

    for (let i = 0; i < n; i++) {
        let best = -Infinity;
        let bestJ = -1;
        const jStart = Math.max(0, i - hi);
        for (let j = i - lo; j >= jStart; j--) {
            const penalty = Math.log((i - j) / period);
            const s = cum[j] - BEAT_TIGHTNESS * penalty * penalty;
            if (s > best) {
                best = s;
                bestJ = j;
            }
        }
        cum[i] = local[i] + (bestJ >= 0 ? best : 0);
        back[i] = bestJ;
    }

    // beat สุดท้าย = คะแนนสะสมสูงสุดในช่วงคาบสุดท้าย
    let end = n - 1;
    let endScore = -Infinity;
    for (let i = Math.max(0, n - Math.round(period)); i < n; i++) {
        if (cum[i] > endScore) {
            endScore = cum[i];
            end = i;
        }
    }
    const beats: number[] = [];
    for (let i = end; i >= 0; i = back[i]) beats.push(i);
    return beats.reverse();
};

/** ต่อ beat ออกไปให้ครอบคลุมตั้งแต่ 0 ถึงจบเพลง ด้วยคาบเดิม */
const extendBeats = (beats: number[], periodSec: number, duration: number): number[] => {
    if (beats.length === 0) {
        const out: number[] = [];
        for (let t = 0; t <= duration; t += periodSec) out.push(t);
        return out;
    }
    const head: number[] = [];
    for (let t = beats[0] - periodSec; t >= -1e-6; t -= periodSec) head.push(Math.max(0, t));
    const tail: number[] = [];
    for (let t = beats[beats.length - 1] + periodSec; t <= duration; t += periodSec) tail.push(t);
    return [...head.reverse(), ...beats, ...tail];
};

/* ------------------------------------------------------------------ */
/* Entry point                                                        */
/* ------------------------------------------------------------------ */

/** `samples` ควรเป็น mono ที่ ANALYSIS_SAMPLE_RATE (รับ rate อื่นได้แต่ความละเอียดเวลาจะเปลี่ยน) */
export const analyzeAudio = (samples: Float32Array, sampleRate: number): JimAnalysis => {
    const frameSec = HOP / sampleRate;
    const duration = samples.length / sampleRate;
    const { onset, low, mid, high, rms } = computeEnvelopes(samples, sampleRate);
    const env = { onset, low, mid, high, rms };
    const period = estimatePeriod(env.onset, frameSec);
    const periodSec = period * frameSec;
    const beatFrames = trackBeats(env.onset, period);
    const beats = extendBeats(
        beatFrames.map((f) => f * frameSec),
        periodSec,
        duration
    );
    return {
        duration,
        frameSec,
        ...env,
        bpm: 60 / periodSec,
        beats,
    };
};
