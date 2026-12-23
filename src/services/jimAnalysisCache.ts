import { JimAnalysis } from "../helpers/jimAnalysis";

/**
 * เก็บผลวิเคราะห์เพลงของ MUDMUE Jim ไว้ใน IndexedDB — รีเฟรชหน้าแล้วเปิดเพลงเดิมไม่ต้องรอวิเคราะห์ใหม่
 *
 * - ราว 1–2 MB ต่อเพลง (Float32Array เก็บใน IndexedDB ได้ตรง ๆ) · เก็บล่าสุด MAX_ENTRIES เพลง
 * - key มีเลขเวอร์ชันของวิธีวิเคราะห์ — แก้ jimAnalysis.ts แล้วผลเปลี่ยน ให้เพิ่ม ANALYSIS_CACHE_VERSION
 *   ผลเก่าจะไม่ถูกใช้ และโดนลบตอนเก็บครั้งถัดไป
 * - ทุกอย่างพังได้แบบเงียบ ๆ (private mode / พื้นที่เต็ม) → แค่กลับไปวิเคราะห์ใหม่เหมือนเดิม
 */

/** เพิ่มเลขนี้เมื่อผลของ analyzeAudio / analyzeStem เปลี่ยน */
export const ANALYSIS_CACHE_VERSION = 1;

const DB_NAME = "mudmue-jim-analysis";
const STORE = "analysis";
/** ข้อมูลเล็ก ๆ ของแต่ละรายการ (ไม่มีตัวผลวิเคราะห์) — ใช้ไล่ลบโดยไม่ต้องโหลดข้อมูลหลาย MB ขึ้นมา */
const META = "meta";
const MAX_ENTRIES = 40;

interface CacheMeta {
    key: string;
    /** key ของเพลง (ไม่รวมเวอร์ชัน/แทร็กแยก) — ใช้ลบทุกแบบของเพลงนั้นทีเดียว */
    trackKey: string;
    version: number;
    savedAt: number;
}

interface CachedAnalysis {
    key: string;
    analysis: JimAnalysis;
}

const cacheKey = (trackKey: string, withStems: boolean) =>
    `v${ANALYSIS_CACHE_VERSION}:${trackKey}${withStems ? "#stems" : ""}`;

const openDb = (): Promise<IDBDatabase> =>
    new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
            reject(new Error("ไม่มี IndexedDB"));
            return;
        }
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
            for (const name of [STORE, META]) {
                if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, { keyPath: "key" });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("เปิดที่เก็บผลวิเคราะห์ไม่ได้"));
    });

const withStore = async <T>(
    mode: IDBTransactionMode,
    fn: (data: IDBObjectStore, meta: IDBObjectStore) => IDBRequest<T> | void
): Promise<T | undefined> => {
    const db = await openDb();
    try {
        return await new Promise<T | undefined>((resolve, reject) => {
            const tx = db.transaction([STORE, META], mode);
            const req = fn(tx.objectStore(STORE), tx.objectStore(META));
            let result: T | undefined;
            if (req) req.onsuccess = () => (result = req.result);
            tx.oncomplete = () => resolve(result);
            tx.onerror = () => reject(tx.error ?? new Error("อ่าน/เขียนผลวิเคราะห์ไม่สำเร็จ"));
            tx.onabort = () => reject(tx.error ?? new Error("อ่าน/เขียนผลวิเคราะห์ไม่สำเร็จ"));
        });
    } finally {
        db.close();
    }
};

export const loadCachedAnalysis = async (trackKey: string, withStems: boolean): Promise<JimAnalysis | null> => {
    try {
        // เวอร์ชันอยู่ใน key แล้ว — key ที่เจอจึงเป็นของเวอร์ชันปัจจุบันเสมอ
        const row = await withStore<CachedAnalysis | undefined>("readonly", (data) => data.get(cacheKey(trackKey, withStems)));
        return row?.analysis ?? null;
    } catch {
        return null;
    }
};

export const saveCachedAnalysis = async (trackKey: string, withStems: boolean, analysis: JimAnalysis): Promise<void> => {
    try {
        const key = cacheKey(trackKey, withStems);
        const meta: CacheMeta = { key, trackKey, version: ANALYSIS_CACHE_VERSION, savedAt: Date.now() };
        await withStore("readwrite", (data, metaStore) => {
            data.put({ key, analysis } satisfies CachedAnalysis);
            metaStore.put(meta);
        });
        await prune();
    } catch (err) {
        console.warn("[jim] เก็บผลวิเคราะห์ไว้ในเครื่องไม่สำเร็จ (ไม่เป็นไร ครั้งหน้าวิเคราะห์ใหม่)", err);
    }
};

/** ลบผลวิเคราะห์ทุกแบบของเพลงนี้ (ตอนลบเพลง) */
export const deleteCachedAnalysis = async (trackKey: string): Promise<void> => {
    try {
        const rows = (await withStore<CacheMeta[]>("readonly", (_, meta) => meta.getAll())) ?? [];
        await removeKeys(rows.filter((r) => r.trackKey === trackKey).map((r) => r.key));
    } catch {
        /* ไม่มีอะไรให้ลบ */
    }
};

/** ทิ้งผลของเวอร์ชันเก่า และเก็บไว้แค่ MAX_ENTRIES อันล่าสุด */
const prune = async (): Promise<void> => {
    const rows = (await withStore<CacheMeta[]>("readonly", (_, meta) => meta.getAll())) ?? [];
    const current = rows.filter((r) => r.version === ANALYSIS_CACHE_VERSION).sort((x, y) => y.savedAt - x.savedAt);
    const stale = [...rows.filter((r) => r.version !== ANALYSIS_CACHE_VERSION), ...current.slice(MAX_ENTRIES)];
    await removeKeys(stale.map((r) => r.key));
};

const removeKeys = async (keys: string[]): Promise<void> => {
    if (keys.length === 0) return;
    await withStore("readwrite", (data, meta) => {
        for (const k of keys) {
            data.delete(k);
            meta.delete(k);
        }
    });
};
