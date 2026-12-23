import { emptyChopData, normalizeChopData } from "../helpers/chop";

import type { ChopData } from "../types/chop";

const CHOP_KEY = "mudmue_chop";

export const loadChop = (): ChopData => {
    try {
        const raw = localStorage.getItem(CHOP_KEY);
        return raw ? normalizeChopData(JSON.parse(raw)) : emptyChopData();
    } catch {
        return emptyChopData();
    }
};

/** คืน false ถ้าเขียนไม่ได้ (โหมดส่วนตัว / ที่เต็ม) — หน้าเว็บจะได้บอกผู้ใช้ */
export const saveChop = (data: ChopData): boolean => {
    try {
        localStorage.setItem(CHOP_KEY, JSON.stringify(data));
        return true;
    } catch {
        return false;
    }
};
