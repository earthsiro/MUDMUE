import { SplendidGrandPiano } from "smplr";
import { getJimAudioContext } from "../jimAudio";

/**
 * เสียงเปียโน — เสียงอัดจากเปียโนจริง (smplr / Splendid Grand Piano)
 * ไฟล์เสียงโหลดจากอินเทอร์เน็ตครั้งแรก (เบราว์เซอร์เก็บ cache ไว้) ระหว่างรอ/ออฟไลน์ใช้เสียงสังเคราะห์แทน
 *
 * คีย์บอร์ด MIDI อย่าง SMK-25 ไม่มีเสียงในตัว เสียงทุกเสียงจึงมาจากตรงนี้
 */

type Stop = (time?: number) => void;

let piano: ReturnType<typeof createPiano> | null = null;
let ready = false;
let loadError = false;
const listeners = new Set<() => void>();

const createPiano = (ctx: AudioContext) => {
    const p = new SplendidGrandPiano(ctx, { decayTime: 0.6 });
    p.ready
        .then(() => {
            ready = true;
            listeners.forEach((l) => l());
        })
        .catch(() => {
            loadError = true;
            listeners.forEach((l) => l());
        });
    return p;
};

/** เริ่มโหลดเสียงเปียโน (เรียกซ้ำได้) */
export const preparePianoSound = (): void => {
    if (!piano) piano = createPiano(getJimAudioContext());
};

export const pianoSoundStatus = (): "loading" | "ready" | "fallback" =>
    ready ? "ready" : loadError ? "fallback" : "loading";

export const onPianoSoundChange = (fn: () => void): (() => void) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

/* --- เสียงสังเคราะห์สำรอง ------------------------------------------- */

const synthNote = (ctx: AudioContext, midi: number, velocity: number, volume: number, duration?: number): Stop => {
    const freq = 440 * 2 ** ((midi - 69) / 12);
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const peak = 0.25 * (velocity / 127) * volume;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.3), now + 0.6);
    gain.connect(ctx.destination);
    const oscs = [1, 2, 3].map((h, i) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? "triangle" : "sine";
        o.frequency.value = freq * h;
        const g = ctx.createGain();
        g.gain.value = [1, 0.35, 0.12][i];
        o.connect(g).connect(gain);
        o.start(now);
        return o;
    });
    const stop = (at = ctx.currentTime) => {
        gain.gain.cancelScheduledValues(at);
        gain.gain.setTargetAtTime(0, at, 0.08);
        oscs.forEach((o) => o.stop(at + 0.5));
    };
    if (duration !== undefined) stop(now + duration);
    return stop;
};

/** เล่นโน้ต — คืนฟังก์ชันหยุด (ไว้เรียกตอนปล่อยคีย์) */
export const playPianoNote = (midi: number, velocity: number, volume: number, duration?: number): Stop => {
    const ctx = getJimAudioContext();
    if (ctx.state !== "running") void ctx.resume();
    if (piano && ready) {
        const v = Math.max(1, Math.min(127, Math.round(velocity * Math.max(0.05, volume))));
        return piano.start({ note: midi, velocity: v, duration: duration ?? null });
    }
    return synthNote(ctx, midi, velocity, volume, duration);
};
