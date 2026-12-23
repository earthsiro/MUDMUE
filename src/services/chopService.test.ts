import { beforeEach, describe, expect, it } from "vitest";
import { emptyChopData, setEntry } from "../helpers/chop";
import { loadChop, saveChop } from "./chopService";

describe("chopService", () => {
    beforeEach(() => localStorage.clear());

    it("ยังไม่เคยบันทึก = ข้อมูลว่าง", () => {
        expect(loadChop()).toEqual(emptyChopData());
    });

    it("บันทึกแล้วอ่านกลับได้เหมือนเดิม", () => {
        const data = setEntry(emptyChopData(), "food", "main", "ข้าวขาหมู", "อร่อย", new Date("2026-11-30T00:00:00Z"));
        expect(saveChop(data)).toBe(true);
        expect(loadChop()).toEqual(data);
    });

    it("ค่าที่เก็บไว้ไม่ใช่ JSON = ข้อมูลว่าง ไม่ throw", () => {
        localStorage.setItem("mudmue_chop", "ไม่ใช่ JSON");
        expect(loadChop()).toEqual(emptyChopData());
    });
});
