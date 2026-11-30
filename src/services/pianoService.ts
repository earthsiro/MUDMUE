import { PianoSettings, StoredMidi } from "../types/piano";

/**
 * ที่เก็บของโหมดเปียโน
 * - ตั้งค่า: localStorage
 * - ไฟล์ .mid: IndexedDB ในเครื่อง (ใช้บนแท็บเล็ตได้โดยไม่ต้องมี beat-server)
 */

const SETTINGS_KEY = "mudmue_jim_piano_settings";
const DB_NAME = "mudmue-jim-piano";
const STORE = "songs";

export const DEFAULT_PIANO_SETTINGS: PianoSettings = {
    mode: "wait",
    hands: "right",
    speed: 0.75,
    fit25: true,
    anyOctave: true,
    showNames: true,
    playOtherHand: true,
    volume: 80,
};

export const loadPianoSettings = (): PianoSettings => {
    try {
        const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
        if (!raw || typeof raw !== "object") return { ...DEFAULT_PIANO_SETTINGS };
        const d = DEFAULT_PIANO_SETTINGS;
        const num = (v: unknown, min: number, max: number, fb: number) =>
            typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fb;
        const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
        return {
            mode: raw.mode === "realtime" || raw.mode === "wait" ? raw.mode : d.mode,
            hands: ["both", "right", "left"].includes(raw.hands) ? raw.hands : d.hands,
            speed: num(raw.speed, 0.25, 1.5, d.speed),
            fit25: bool(raw.fit25, d.fit25),
            anyOctave: bool(raw.anyOctave, d.anyOctave),
            showNames: bool(raw.showNames, d.showNames),
            playOtherHand: bool(raw.playOtherHand, d.playOtherHand),
            volume: num(raw.volume, 0, 100, d.volume),
        };
    } catch {
        return { ...DEFAULT_PIANO_SETTINGS };
    }
};

export const savePianoSettings = (s: PianoSettings): void => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
};

/* ------------------------------------------------------------------ */
/* IndexedDB                                                          */
/* ------------------------------------------------------------------ */

const openDb = (): Promise<IDBDatabase> =>
    new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "id" });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("เปิดที่เก็บเพลงในเครื่องไม่ได้"));
    });

const run = async <T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const db = await openDb();
    try {
        return await new Promise<T>((resolve, reject) => {
            const req = fn(db.transaction(STORE, mode).objectStore(STORE));
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error ?? new Error("อ่าน/เขียนที่เก็บเพลงไม่สำเร็จ"));
        });
    } finally {
        db.close();
    }
};

export const listMidiSongs = async (): Promise<StoredMidi[]> => {
    const all = await run<StoredMidi[]>("readonly", (s) => s.getAll() as IDBRequest<StoredMidi[]>);
    return all.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
};

export const getMidiSong = (id: string) =>
    run<StoredMidi | undefined>("readonly", (s) => s.get(id) as IDBRequest<StoredMidi | undefined>);

export const saveMidiSong = (song: StoredMidi) => run("readwrite", (s) => s.put(song));

export const deleteMidiSong = (id: string) => run("readwrite", (s) => s.delete(id));

export const newMidiId = (): string => `mid_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
