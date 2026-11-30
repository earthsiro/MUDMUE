import { JIM_LANE_OPTIONS, JimBest, JimDifficulty, JimLaneCount, JimResult, JimSettings, JimStemStatus, JimTrack } from "../types/jim";

/**
 * ที่เก็บข้อมูลของ MUDMUE Jim
 *
 * - localStorage: ตั้งค่า (ปุ่ม/ความเร็ว/offset/ที่อยู่ server) และคะแนนสูงสุดรายเพลงรายความยาก
 * - beat-server ในเครื่อง (`beat-server/server.py`): ไฟล์เพลง + รูปปก
 *   หน้าเว็บที่ deploy บน GitHub Pages ก็เรียก localhost ได้ ถ้าเปิด server ไว้
 */

const JIM_SETTINGS_KEY = "mudmue_jim_settings";
const JIM_BESTS_KEY = "mudmue_jim_bests";

export const DEFAULT_JIM_KEYS: Record<JimLaneCount, string[]> = {
    4: ["KeyD", "KeyF", "KeyJ", "KeyK"],
    5: ["KeyD", "KeyF", "Space", "KeyJ", "KeyK"],
    6: ["KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL"],
};

export const DEFAULT_JIM_SETTINGS: JimSettings = {
    keyMap: { 4: [...DEFAULT_JIM_KEYS[4]], 5: [...DEFAULT_JIM_KEYS[5]], 6: [...DEFAULT_JIM_KEYS[6]] },
    lanes: 4,
    speed: 6,
    offsetMs: 0,
    volume: 80,
    serverUrl: "http://localhost:8765",
};

const isKeyList = (v: unknown, n: number): v is string[] =>
    Array.isArray(v) && v.length === n && v.every((k) => typeof k === "string") && new Set(v).size === n;

export const isJimLaneCount = (v: unknown): v is JimLaneCount => JIM_LANE_OPTIONS.includes(v as JimLaneCount);

const clamp = (v: unknown, min: number, max: number, fallback: number): number =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;

export const loadJimSettings = (): JimSettings => {
    try {
        const raw = JSON.parse(localStorage.getItem(JIM_SETTINGS_KEY) ?? "null");
        if (!raw || typeof raw !== "object") return structuredCloneSettings(DEFAULT_JIM_SETTINGS);
        // เวอร์ชันแรกเก็บ `keys` (4 lane) ตรง ๆ — ย้ายเข้า keyMap[4]
        const legacy4 = isKeyList(raw.keys, 4) ? raw.keys : null;
        const map = raw.keyMap && typeof raw.keyMap === "object" ? raw.keyMap : {};
        const keyMap = Object.fromEntries(
            JIM_LANE_OPTIONS.map((n) => [
                n,
                [...(isKeyList(map[n], n) ? map[n] : n === 4 && legacy4 ? legacy4 : DEFAULT_JIM_KEYS[n])],
            ])
        ) as Record<JimLaneCount, string[]>;
        return {
            keyMap,
            lanes: isJimLaneCount(raw.lanes) ? raw.lanes : DEFAULT_JIM_SETTINGS.lanes,
            speed: clamp(raw.speed, 1, 15, DEFAULT_JIM_SETTINGS.speed),
            offsetMs: clamp(raw.offsetMs, -300, 300, DEFAULT_JIM_SETTINGS.offsetMs),
            volume: clamp(raw.volume, 0, 100, DEFAULT_JIM_SETTINGS.volume),
            serverUrl:
                typeof raw.serverUrl === "string" && raw.serverUrl.trim()
                    ? raw.serverUrl.trim()
                    : DEFAULT_JIM_SETTINGS.serverUrl,
        };
    } catch {
        return structuredCloneSettings(DEFAULT_JIM_SETTINGS);
    }
};

const structuredCloneSettings = (src: JimSettings): JimSettings => ({
    ...src,
    keyMap: { 4: [...src.keyMap[4]], 5: [...src.keyMap[5]], 6: [...src.keyMap[6]] },
});

export const defaultJimSettings = (): JimSettings => structuredCloneSettings(DEFAULT_JIM_SETTINGS);

export const saveJimSettings = (settings: JimSettings): void => {
    localStorage.setItem(JIM_SETTINGS_KEY, JSON.stringify(settings));
};

/* ------------------------------------------------------------------ */
/* Bests                                                              */
/* ------------------------------------------------------------------ */

/** ช่องเก็บสถิติ: 4 lane ใช้ชื่อความยากตรง ๆ (เข้ากับข้อมูลเดิม) · 5/6 lane = "hard-6k" */
export const jimBestSlot = (difficulty: JimDifficulty, lanes: JimLaneCount = 4): string =>
    lanes === 4 ? difficulty : `${difficulty}-${lanes}k`;

type BestMap = Record<string, Record<string, JimBest>>;

export const loadJimBests = (): BestMap => {
    try {
        const raw = JSON.parse(localStorage.getItem(JIM_BESTS_KEY) ?? "{}");
        return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch {
        return {};
    }
};

export const getJimBest = (trackKey: string, difficulty: JimDifficulty, lanes: JimLaneCount = 4): JimBest | null =>
    loadJimBests()[trackKey]?.[jimBestSlot(difficulty, lanes)] ?? null;

/** บันทึกถ้าเป็นคะแนนใหม่ที่ดีกว่า — คืน true ถ้าทำลายสถิติ (FC ที่ได้ภายหลังจะติดไปด้วยเสมอ) */
export const saveJimBest = (
    trackKey: string,
    difficulty: JimDifficulty,
    result: JimResult,
    lanes: JimLaneCount = 4,
    now: Date = new Date()
): boolean => {
    const slot = jimBestSlot(difficulty, lanes);
    const bests = loadJimBests();
    const prev = bests[trackKey]?.[slot];
    const isNewBest = !prev || result.score > prev.score;
    const next: JimBest = isNewBest
        ? {
              score: result.score,
              grade: result.grade,
              accuracy: result.accuracy,
              maxCombo: Math.max(result.maxCombo, prev?.maxCombo ?? 0),
              fullCombo: result.fullCombo || !!prev?.fullCombo,
              playedAt: now.toISOString(),
          }
        : {
              ...prev,
              maxCombo: Math.max(prev.maxCombo, result.maxCombo),
              fullCombo: prev.fullCombo || result.fullCombo,
          };
    bests[trackKey] = { ...bests[trackKey], [slot]: next };
    localStorage.setItem(JIM_BESTS_KEY, JSON.stringify(bests));
    return isNewBest;
};

export const deleteJimBests = (trackKey: string): void => {
    const bests = loadJimBests();
    delete bests[trackKey];
    localStorage.setItem(JIM_BESTS_KEY, JSON.stringify(bests));
};

/* ------------------------------------------------------------------ */
/* beat-server client                                                 */
/* ------------------------------------------------------------------ */

const base = (serverUrl: string) => serverUrl.replace(/\/+$/, "");

const request = async <T>(serverUrl: string, path: string, init?: RequestInit): Promise<T> => {
    const res = await fetch(`${base(serverUrl)}${path}`, init);
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(body?.error ?? `server ตอบกลับ ${res.status}`);
    return body as T;
};

export const pingJimServer = async (serverUrl: string): Promise<boolean> => {
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(`${base(serverUrl)}/api/health`, { signal: controller.signal });
        clearTimeout(timer);
        return res.ok;
    } catch {
        return false;
    }
};

export const listJimTracks = (serverUrl: string) => request<JimTrack[]>(serverUrl, "/api/tracks");

export const getJimTrack = (serverUrl: string, id: string) =>
    request<JimTrack>(serverUrl, `/api/tracks/${encodeURIComponent(id)}`);

export const addJimTrack = (serverUrl: string, url: string) =>
    request<JimTrack>(serverUrl, "/api/tracks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
    });

export const deleteJimTrack = (serverUrl: string, id: string) =>
    request<{ ok: true }>(serverUrl, `/api/tracks/${encodeURIComponent(id)}`, { method: "DELETE" });

export const jimAudioUrl = (serverUrl: string, id: string) =>
    `${base(serverUrl)}/api/tracks/${encodeURIComponent(id)}/audio`;

export const jimStemUrl = (serverUrl: string, id: string, name: "drums" | "vocals") =>
    `${base(serverUrl)}/api/tracks/${encodeURIComponent(id)}/stems/${name}`;

/** สั่งแยกเสียงใหม่ (เช่นครั้งก่อนล้มเหลว) */
export const retryJimStems = (serverUrl: string, id: string) =>
    request<{ stems: JimStemStatus }>(serverUrl, `/api/tracks/${encodeURIComponent(id)}/stems`, { method: "POST" });

export const jimCoverUrl = (serverUrl: string, id: string) =>
    `${base(serverUrl)}/api/tracks/${encodeURIComponent(id)}/cover`;

/** key ของคะแนนสูงสุด — เพลงจาก server ใช้ id, ไฟล์ในเครื่องใช้ชื่อ+ขนาด */
export const jimTrackKey = (source: { id: string } | { file: File }): string =>
    "id" in source ? `yt:${source.id}` : `file:${source.file.name}:${source.file.size}`;
