import type { ChopCourseConfig, ChopMenuConfig } from "../configs/chopMenus";
import type { ChopData, ChopEntry } from "../types/chop";

/** ฟังก์ชันล้วนของ MUDMUE Chop — ไม่แตะ localStorage (อยู่ใน services/chopService.ts) */

export const emptyChopData = (): ChopData => ({ v: 1, entries: {}, featured: {} });

export const isFilled = (entry: ChopEntry | undefined): entry is ChopEntry => !!entry && entry.title.trim() !== "";

export const getEntry = (data: ChopData, menuId: string, courseId: string): ChopEntry | undefined => {
    const entry = data.entries[menuId]?.[courseId];
    return isFilled(entry) ? entry : undefined;
};

export interface ChopCourseView {
    course: ChopCourseConfig;
    /** ลำดับใน config (เริ่ม 1) — ใช้เป็นเลขคอร์สบนใบเมนู */
    no: number;
    entry?: ChopEntry;
}

/** คอร์สของเมนูตามลำดับใน config พร้อมคำตอบ (ถ้ามี) */
export const courseViews = (data: ChopData, menu: ChopMenuConfig): ChopCourseView[] =>
    menu.courses.map((course, i) => ({ course, no: i + 1, entry: getEntry(data, menu.id, course.id) }));

export const filledCount = (data: ChopData, menu: ChopMenuConfig): number =>
    menu.courses.filter((c) => getEntry(data, menu.id, c.id)).length;

/**
 * คอร์สที่จะขึ้นหน้ารวม — ดูกติกาใน `ChopData.featured`
 * คืน `undefined` เมื่อไม่มีอะไรให้โชว์ (เลือก "ไม่โชว์" หรือยังไม่ได้กรอกเลย)
 */
export const resolveFeatured = (data: ChopData, menu: ChopMenuConfig): ChopCourseView | undefined => {
    const views = courseViews(data, menu).filter((v) => v.entry);
    if (!views.length) return undefined;
    if (!(menu.id in data.featured)) return views[0];
    const picked = data.featured[menu.id];
    if (picked === null) return undefined;
    return views.find((v) => v.course.id === picked) ?? views[0];
};

/** ผู้ใช้เลือก "ไม่โชว์" ไว้หรือเปล่า (แยกจากกรณียังไม่ได้กรอก) */
export const isHidden = (data: ChopData, menuId: string): boolean => data.featured[menuId] === null;

/**
 * เขียน/ลบคำตอบของ 1 คอร์ส (คืนก้อนใหม่ ไม่แก้ของเดิม)
 * ชื่อว่าง = ลบคำตอบทิ้ง (เหตุผลที่กรอกค้างไว้หายไปด้วย เพราะไม่มีชื่อก็ไม่มีอะไรให้อธิบาย)
 */
export const setEntry = (
    data: ChopData,
    menuId: string,
    courseId: string,
    title: string,
    note: string,
    now: Date = new Date()
): ChopData => {
    const menuEntries = { ...(data.entries[menuId] ?? {}) };
    const cleanTitle = title.trim();
    const cleanNote = note.trim();
    const prev = menuEntries[courseId];

    if (!cleanTitle) {
        delete menuEntries[courseId];
    } else if (prev && prev.title === cleanTitle && (prev.note ?? "") === cleanNote) {
        return data;
    } else {
        menuEntries[courseId] = {
            title: cleanTitle,
            ...(cleanNote ? { note: cleanNote } : {}),
            updatedAt: now.toISOString(),
        };
    }
    return { ...data, entries: { ...data.entries, [menuId]: menuEntries } };
};

export const setFeatured = (data: ChopData, menuId: string, courseId: string | null): ChopData => ({
    ...data,
    featured: { ...data.featured, [menuId]: courseId },
});

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * อ่านข้อมูลจาก localStorage แบบไม่เชื่อใจ — ก้อนพังหรือหน้าตาไม่ตรงให้ทิ้งเฉพาะส่วนที่พัง
 * คอร์ส/เมนูที่ไม่อยู่ใน config แล้วไม่ทิ้ง (ใส่กลับเข้า config เมื่อไหร่ก็เห็นคำตอบเดิม)
 */
export const normalizeChopData = (raw: unknown): ChopData => {
    const out = emptyChopData();
    if (!isRecord(raw)) return out;

    if (isRecord(raw.entries)) {
        for (const [menuId, courses] of Object.entries(raw.entries)) {
            if (!isRecord(courses)) continue;
            const kept: Record<string, ChopEntry> = {};
            for (const [courseId, e] of Object.entries(courses)) {
                if (!isRecord(e) || typeof e.title !== "string" || !e.title.trim()) continue;
                kept[courseId] = {
                    title: e.title.trim(),
                    ...(typeof e.note === "string" && e.note.trim() ? { note: e.note.trim() } : {}),
                    updatedAt: typeof e.updatedAt === "string" ? e.updatedAt : new Date(0).toISOString(),
                };
            }
            if (Object.keys(kept).length) out.entries[menuId] = kept;
        }
    }

    if (isRecord(raw.featured)) {
        for (const [menuId, v] of Object.entries(raw.featured)) {
            if (v === null || typeof v === "string") out.featured[menuId] = v;
        }
    }
    return out;
};

/** ข้อความสรุปหน้ารวม (ไว้คัดลอกไปวางในแชต) */
export const chopSummaryText = (data: ChopData, menus: ChopMenuConfig[]): string => {
    const lines = menus.flatMap((menu) => {
        const f = resolveFeatured(data, menu);
        return f?.entry ? [`${menu.name} · ${f.course.name}: ${f.entry.title}`] : [];
    });
    return ["เมนูที่หนึ่งในใจ", ...lines].join("\n");
};
