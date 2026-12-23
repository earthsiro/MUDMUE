import { stringPitch } from "../../helpers/khuengTension";

let context: AudioContext | undefined;
let playing: GainNode[] = [];

/** ตัดเสียงที่เล่นอยู่หรือรอเล่น */
export const silence = () => {
    playing.forEach((g) => g.disconnect());
    playing = [];
};

const play = (lbs: number, strength: number, delay: number, cork: boolean) => {
    try {
        context ??= new AudioContext();
    } catch {
        return; // เครื่องไม่รองรับเสียง ภาพยังเล่นต่อได้
    }
    const ctx = context;
    void ctx.resume();
    const at = ctx.currentTime + delay;
    const out = ctx.createGain();
    out.gain.value = 0.12 + 0.3 * strength;
    out.connect(ctx.destination);
    playing.push(out);

    const envelope = (peak: number, seconds: number) => {
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, 0);
        g.gain.setValueAtTime(peak, at);
        g.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
        g.connect(out);
        return g;
    };

    const pitch = stringPitch(lbs);
    [
        [1, 0.7, 0.16],
        [1.59, 0.25, 0.09],
        [2.3, 0.12, 0.05],
    ].forEach(([ratio, peak, seconds]) => {
        const tone = ctx.createOscillator();
        tone.frequency.value = pitch * ratio;
        tone.connect(envelope(peak, seconds));
        tone.start(at);
        tone.stop(at + seconds);
    });

    if (!cork) return;
    const length = Math.round(ctx.sampleRate * 0.03);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const thud = ctx.createBufferSource();
    thud.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900 + 1400 * strength;
    filter.Q.value = 0.7;
    thud.connect(filter).connect(envelope(0.9, 0.03));
    thud.start(at);
};

/** เสียงตีสังเคราะห์: หัวคอร์กกระทบสั้น ๆ + เอ็นก้องตามความตึง (เล่นความเร็วจริง ไม่ได้ช้าตามภาพ) */
export const playHit = (lbs: number, strength: number, delay: number) => play(lbs, strength, delay, true);

/** ดีดเอ็นเบา ๆ ให้ได้ยินว่าความตึงนี้เสียงประมาณไหน */
export const pluck = (lbs: number) => {
    silence();
    play(lbs, 0, 0, false);
};
