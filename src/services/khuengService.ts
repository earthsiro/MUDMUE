/** วันที่ขึ้นเอ็นล่าสุดของไม้แต่ละอัน (yyyy-mm-dd) — เก็บในเครื่องนี้เท่านั้น */
const KEY = "mudmue_khueng_strung_on";

type StrungDates = Record<string, string>;

const read = (): StrungDates => {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
        return saved && typeof saved === "object" ? (saved as StrungDates) : {};
    } catch {
        return {};
    }
};

export const getStrungOn = (racketId: string) => {
    const date = read()[racketId];
    return typeof date === "string" ? date : "";
};

export const saveStrungOn = (racketId: string, date: string) => {
    try {
        localStorage.setItem(KEY, JSON.stringify({ ...read(), [racketId]: date }));
    } catch {
        // เก็บไม่ได้ (เช่นโหมดส่วนตัว) ก็ยังใช้หน้านี้ต่อได้
    }
};
