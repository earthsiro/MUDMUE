import {
    DEFAULT_JIM_KEYS,
    DEFAULT_JIM_SETTINGS,
    getJimBest,
    jimTrackKey,
    loadJimSettings,
    saveJimBest,
    saveJimSettings,
} from "./jimService";
import { describe, expect, it } from "vitest";

import { JimResult } from "../types/jim";

const result = (score: number, extra: Partial<JimResult> = {}): JimResult => ({
    score,
    accuracy: score / 10_000,
    maxCombo: 10,
    counts: { perfect: 10, great: 0, good: 0, miss: 0 },
    total: 10,
    grade: "A",
    fullCombo: false,
    allPerfect: false,
    ...extra,
});

describe("jim settings", () => {
    it("ไม่มีข้อมูล = ค่าเริ่มต้น", () => {
        expect(loadJimSettings()).toEqual(DEFAULT_JIM_SETTINGS);
    });

    it("บันทึกแล้วอ่านกลับได้", () => {
        saveJimSettings({ ...DEFAULT_JIM_SETTINGS, speed: 9, offsetMs: -40 });
        expect(loadJimSettings()).toMatchObject({ speed: 9, offsetMs: -40 });
    });

    it("ค่าที่หลุดช่วงถูกบีบกลับ และ JSON พังได้ค่าเริ่มต้น", () => {
        localStorage.setItem("mudmue_jim_settings", JSON.stringify({ speed: 99, keys: ["a"] }));
        expect(loadJimSettings()).toMatchObject({ speed: 15, keyMap: DEFAULT_JIM_SETTINGS.keyMap });
        localStorage.setItem("mudmue_jim_settings", "{oops");
        expect(loadJimSettings()).toEqual(DEFAULT_JIM_SETTINGS);
    });
});

describe("jim settings — ย้ายข้อมูลเวอร์ชันแรก", () => {
    it("keys แบบเดิม (4 lane) ย้ายเข้า keyMap[4] ส่วน 5/6 ได้ค่าเริ่มต้น", () => {
        localStorage.setItem("mudmue_jim_settings", JSON.stringify({ keys: ["KeyA", "KeyS", "KeyK", "KeyL"] }));
        const s = loadJimSettings();
        expect(s.keyMap[4]).toEqual(["KeyA", "KeyS", "KeyK", "KeyL"]);
        expect(s.keyMap[6]).toEqual(DEFAULT_JIM_KEYS[6]);
        expect(s.lanes).toBe(4);
    });

    it("ปุ่มซ้ำกันใน lane เดียวกันถือว่าเสีย ใช้ค่าเริ่มต้น", () => {
        localStorage.setItem("mudmue_jim_settings", JSON.stringify({ keyMap: { 5: ["KeyA", "KeyA", "KeyB", "KeyC", "KeyD"] } }));
        expect(loadJimSettings().keyMap[5]).toEqual(DEFAULT_JIM_KEYS[5]);
    });
});

describe("jim bests", () => {
    it("เก็บเฉพาะคะแนนที่ดีกว่า แต่ FC/คอมโบสูงสุดสะสมไว้", () => {
        expect(saveJimBest("yt:a", "normal", result(800_000))).toBe(true);
        expect(saveJimBest("yt:a", "normal", result(700_000, { fullCombo: true, maxCombo: 50 }))).toBe(false);
        expect(getJimBest("yt:a", "normal")).toMatchObject({ score: 800_000, fullCombo: true, maxCombo: 50 });
        expect(saveJimBest("yt:a", "normal", result(900_000))).toBe(true);
        expect(getJimBest("yt:a", "normal")).toMatchObject({ score: 900_000, fullCombo: true });
        expect(getJimBest("yt:a", "hard")).toBeNull();
    });

    it("สถิติ 4K / 6K แยกกัน", () => {
        saveJimBest("yt:b", "hard", result(800_000), 6);
        expect(getJimBest("yt:b", "hard", 6)?.score).toBe(800_000);
        expect(getJimBest("yt:b", "hard")).toBeNull();
    });

    it("key ของเพลง", () => {
        expect(jimTrackKey({ id: "abc" })).toBe("yt:abc");
        expect(jimTrackKey({ file: { name: "x.mp3", size: 3 } as File })).toBe("file:x.mp3:3");
    });
});
