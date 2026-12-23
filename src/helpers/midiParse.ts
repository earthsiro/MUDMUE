/**
 * อ่านไฟล์ Standard MIDI (.mid) — format 0 และ 1 — pure ล้วน ไม่ใช้ไลบรารี
 *
 * ได้โน้ตทุกตัวเป็นวินาที (คิด tempo ที่เปลี่ยนกลางเพลงแล้ว), ชื่อ track, จังหวะ (time signature)
 * และเวลาเริ่มของแต่ละห้อง สำหรับวาดเส้นห้อง
 */

export interface MidiNote {
    midi: number;
    /** วินาที */
    start: number;
    end: number;
    /** 1–127 */
    velocity: number;
    channel: number;
    track: number;
}

export interface MidiTrackInfo {
    name: string;
    noteCount: number;
}

export interface ParsedMidi {
    format: number;
    tracks: MidiTrackInfo[];
    notes: MidiNote[];
    /** BPM ตอนเริ่มเพลง */
    bpm: number;
    timeSignature: { numerator: number; denominator: number };
    /** เวลาเริ่มของแต่ละห้อง (วินาที) */
    bars: number[];
    duration: number;
}

export class MidiParseError extends Error {}

class Reader {
    pos = 0;
    constructor(private readonly data: Uint8Array) {}
    get length() {
        return this.data.length;
    }
    u8(): number {
        if (this.pos >= this.data.length) throw new MidiParseError("ไฟล์ MIDI จบก่อนกำหนด");
        return this.data[this.pos++];
    }
    u16(): number {
        return (this.u8() << 8) | this.u8();
    }
    u32(): number {
        return ((this.u8() << 24) >>> 0) + (this.u8() << 16) + (this.u8() << 8) + this.u8();
    }
    str(n: number): string {
        let s = "";
        for (let i = 0; i < n; i++) s += String.fromCharCode(this.u8());
        return s;
    }
    bytes(n: number): Uint8Array {
        if (this.pos + n > this.data.length) throw new MidiParseError("ไฟล์ MIDI จบก่อนกำหนด");
        const out = this.data.subarray(this.pos, this.pos + n);
        this.pos += n;
        return out;
    }
    vlq(): number {
        let value = 0;
        for (let i = 0; i < 4; i++) {
            const b = this.u8();
            value = (value << 7) | (b & 0x7f);
            if ((b & 0x80) === 0) return value;
        }
        throw new MidiParseError("ค่าความยาวในไฟล์ MIDI ผิดรูปแบบ");
    }
}

const decodeText = (bytes: Uint8Array): string => {
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim();
    } catch {
        return Array.from(bytes, (b) => String.fromCharCode(b)).join("").trim();
    }
};

interface RawNote {
    midi: number;
    startTick: number;
    endTick: number;
    velocity: number;
    channel: number;
    track: number;
}

export const parseMidi = (input: ArrayBuffer | Uint8Array): ParsedMidi => {
    const data = input instanceof Uint8Array ? input : new Uint8Array(input);
    const r = new Reader(data);
    if (data.length < 14 || r.str(4) !== "MThd") throw new MidiParseError("ไม่ใช่ไฟล์ MIDI (.mid)");
    const headerLen = r.u32();
    const format = r.u16();
    const trackCount = r.u16();
    const division = r.u16();
    r.pos = 8 + headerLen;
    if (format > 2) throw new MidiParseError(`ไม่รองรับ MIDI format ${format}`);

    // division: บิตบนสุด 0 = ticks ต่อตัวดำ, 1 = SMPTE (เฟรม/วินาที × ticks/เฟรม)
    const smpte = (division & 0x8000) !== 0;
    const ppq = smpte ? 0 : division;
    const ticksPerSecondSmpte = smpte ? -((division >> 8) << 24 >> 24) * (division & 0xff) : 0;

    const tempos: { tick: number; usPerQuarter: number }[] = [];
    let timeSig: { tick: number; numerator: number; denominator: number } | null = null;
    const tracks: MidiTrackInfo[] = [];
    const raw: RawNote[] = [];
    let lastTick = 0;

    for (let t = 0; t < trackCount && r.pos + 8 <= data.length; t++) {
        const id = r.str(4);
        const len = r.u32();
        const end = Math.min(data.length, r.pos + len);
        if (id !== "MTrk") {
            r.pos = end;
            t--;
            continue;
        }
        let tick = 0;
        let running = 0;
        let name = "";
        let noteCount = 0;
        const open = new Map<number, { tick: number; velocity: number }[]>();

        const close = (channel: number, midi: number, atTick: number) => {
            const stack = open.get(channel * 128 + midi);
            const on = stack?.shift();
            if (!on) return;
            raw.push({ midi, startTick: on.tick, endTick: Math.max(atTick, on.tick + 1), velocity: on.velocity, channel, track: t });
            noteCount++;
        };

        while (r.pos < end) {
            tick += r.vlq();
            let status = r.u8();
            if (status < 0x80) {
                if (!running) throw new MidiParseError("ไฟล์ MIDI ผิดรูปแบบ (running status)");
                r.pos--;
                status = running;
            }
            if (status === 0xff) {
                running = 0;
                const type = r.u8();
                const body = r.bytes(r.vlq());
                if (type === 0x51 && body.length >= 3) {
                    tempos.push({ tick, usPerQuarter: (body[0] << 16) | (body[1] << 8) | body[2] });
                } else if (type === 0x58 && body.length >= 2 && (!timeSig || tick < timeSig.tick)) {
                    timeSig = { tick, numerator: body[0], denominator: 2 ** body[1] };
                } else if (type === 0x03 && !name) {
                    name = decodeText(body);
                } else if (type === 0x2f) {
                    break;
                }
                continue;
            }
            if (status === 0xf0 || status === 0xf7) {
                running = 0;
                r.bytes(r.vlq());
                continue;
            }
            running = status;
            const cmd = status & 0xf0;
            const channel = status & 0x0f;
            if (cmd === 0xc0 || cmd === 0xd0) {
                r.u8();
                continue;
            }
            const d1 = r.u8();
            const d2 = r.u8();
            if (cmd === 0x90 && d2 > 0) {
                const key = channel * 128 + d1;
                // โน้ตเดิมกดซ้ำโดยยังไม่ปล่อย = ตัดตัวเก่าที่จุดนี้
                if (open.get(key)?.length) close(channel, d1, tick);
                if (!open.has(key)) open.set(key, []);
                open.get(key)!.push({ tick, velocity: d2 });
            } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
                close(channel, d1, tick);
            }
        }
        // โน้ตที่ไม่มีคำสั่งปล่อย ให้จบตอนจบ track
        for (const [key, stack] of open) {
            for (const on of stack) {
                raw.push({
                    midi: key % 128,
                    startTick: on.tick,
                    endTick: Math.max(tick, on.tick + 1),
                    velocity: on.velocity,
                    channel: Math.floor(key / 128),
                    track: t,
                });
                noteCount++;
            }
        }
        lastTick = Math.max(lastTick, tick);
        tracks.push({ name, noteCount });
        r.pos = end;
    }

    /* --- ticks → วินาที (ตาม tempo ที่เปลี่ยนไปเรื่อย ๆ) --------------------- */
    tempos.sort((a, b) => a.tick - b.tick);
    if (tempos.length === 0 || tempos[0].tick > 0) tempos.unshift({ tick: 0, usPerQuarter: 500000 });
    const segments: { tick: number; sec: number; secPerTick: number }[] = [];
    let sec = 0;
    for (let i = 0; i < tempos.length; i++) {
        const secPerTick = smpte ? 1 / ticksPerSecondSmpte : tempos[i].usPerQuarter / 1e6 / ppq;
        if (i > 0) sec += (tempos[i].tick - segments[i - 1].tick) * segments[i - 1].secPerTick;
        segments.push({ tick: tempos[i].tick, sec, secPerTick });
    }
    const toSec = (tick: number): number => {
        let lo = 0;
        let hi = segments.length - 1;
        while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            if (segments[mid].tick <= tick) lo = mid;
            else hi = mid - 1;
        }
        const s = segments[lo];
        return s.sec + (tick - s.tick) * s.secPerTick;
    };

    const notes: MidiNote[] = raw
        .map((n) => ({
            midi: n.midi,
            start: toSec(n.startTick),
            end: toSec(n.endTick),
            velocity: n.velocity,
            channel: n.channel,
            track: n.track,
        }))
        .sort((a, b) => a.start - b.start || a.midi - b.midi);

    const numerator = timeSig?.numerator || 4;
    const denominator = timeSig?.denominator || 4;
    const bars: number[] = [];
    const lastNoteTick = raw.reduce((m, n) => Math.max(m, n.endTick), 0);
    const endTick = Math.max(lastNoteTick, 1);
    if (!smpte && ppq > 0) {
        const ticksPerBar = (ppq * 4 * numerator) / denominator;
        for (let tk = timeSig?.tick ?? 0; tk <= endTick + ticksPerBar && bars.length < 5000; tk += ticksPerBar) {
            bars.push(toSec(tk));
        }
    }

    return {
        format,
        tracks,
        notes,
        bpm: smpte ? 120 : 60_000_000 / tempos[0].usPerQuarter,
        timeSignature: { numerator, denominator },
        bars,
        duration: notes.reduce((m, n) => Math.max(m, n.end), 0) || toSec(lastTick),
    };
};
