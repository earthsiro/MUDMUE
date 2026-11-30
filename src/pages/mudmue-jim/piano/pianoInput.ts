/**
 * รับการกดคีย์เปียโน 2 ทาง: คีย์บอร์ด MIDI (Web MIDI — Chrome บนคอม/Android) และคีย์บอร์ดคอม
 *
 * คีย์บอร์ดคอม (เผื่อยังไม่มีคีย์บอร์ด MIDI):
 *   A W S E D F T G Y H U J K O L P ;  = C C# D D# E F F# G G# A A# B C C# D D# E
 *   Z / X = เลื่อน octave ลง/ขึ้น
 */

export type NoteHandler = (midi: number, velocity: number) => void;

export interface MidiStatus {
    supported: boolean;
    devices: string[];
    error?: string;
}

/** channel 10 (index 9) = pad กลองของ SMK-25 — ไม่นับเป็นโน้ตเปียโน */
const PAD_CHANNEL = 9;

export const connectMidi = (
    onDown: NoteHandler,
    onUp: (midi: number) => void,
    onStatus: (s: MidiStatus) => void
): (() => void) => {
    if (typeof navigator === "undefined" || typeof navigator.requestMIDIAccess !== "function") {
        onStatus({ supported: false, devices: [] });
        return () => {};
    }
    let access: MIDIAccess | null = null;
    let disposed = false;

    const onMessage = (e: MIDIMessageEvent) => {
        const data = e.data;
        if (!data || data.length < 3) return;
        const cmd = data[0] & 0xf0;
        const channel = data[0] & 0x0f;
        if (channel === PAD_CHANNEL) return;
        if (cmd === 0x90 && data[2] > 0) onDown(data[1], data[2]);
        else if (cmd === 0x80 || (cmd === 0x90 && data[2] === 0)) onUp(data[1]);
    };

    const attach = () => {
        if (!access) return;
        const names: string[] = [];
        access.inputs.forEach((input) => {
            input.onmidimessage = onMessage;
            names.push(input.name || "คีย์บอร์ด MIDI");
        });
        onStatus({ supported: true, devices: names });
    };

    navigator
        .requestMIDIAccess()
        .then((a) => {
            if (disposed) return;
            access = a;
            a.onstatechange = attach;
            attach();
        })
        .catch((err: unknown) => {
            onStatus({ supported: true, devices: [], error: err instanceof Error ? err.message : "ไม่ได้รับอนุญาตให้ใช้ MIDI" });
        });

    return () => {
        disposed = true;
        if (access) {
            access.onstatechange = null;
            access.inputs.forEach((input) => {
                input.onmidimessage = null;
            });
        }
    };
};

const KEY_OFFSETS: Record<string, number> = {
    KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9,
    KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16,
};

/** คืน midi ของคีย์บนคีย์บอร์ดคอม (หรือ null) */
export const computerKeyToMidi = (code: string, baseC: number): number | null =>
    code in KEY_OFFSETS ? baseC + KEY_OFFSETS[code] : null;
