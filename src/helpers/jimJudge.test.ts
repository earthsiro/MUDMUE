import { createJudge, gradeOf, pressLane, releaseLane, resultOf, scoreOf, updateJudge } from "./jimJudge";
import { describe, expect, it } from "vitest";

import { JimNote } from "../types/jim";

const taps: JimNote[] = [
    { time: 1, lane: 0 },
    { time: 1.5, lane: 1 },
    { time: 2, lane: 0 },
];

describe("pressLane", () => {
    it("ตัดสินตามระยะห่างจากเวลาโน้ต", () => {
        const s = createJudge(taps);
        expect(pressLane(s, 0, 1.02)?.judgment).toBe("perfect");
        expect(pressLane(s, 1, 1.43)?.judgment).toBe("great");
        expect(pressLane(s, 0, 2.12)?.judgment).toBe("good");
        expect(s.combo).toBe(3);
    });

    it("กดเร็วเกินไปมาก ๆ ไม่นับ แต่ถ้าเร็วนิดเดียวเกิน good = miss", () => {
        const s = createJudge(taps);
        expect(pressLane(s, 0, 0.5)).toBeNull();
        expect(pressLane(s, 0, 0.84)?.judgment).toBe("miss");
        expect(s.states[0].head).toBe("miss");
    });

    it("กด lane ที่ไม่มีโน้ตไม่มีผล", () => {
        const s = createJudge(taps);
        expect(pressLane(s, 3, 1)).toBeNull();
        expect(s.judged).toBe(0);
    });

    it("กดสองครั้งใน lane เดียวกันจะไปตัดสินโน้ตตัวถัดไป", () => {
        const s = createJudge(taps);
        pressLane(s, 0, 1);
        const second = pressLane(s, 0, 1.9);
        expect(second?.noteIndex).toBe(2);
    });
});

describe("updateJudge", () => {
    it("โน้ตที่เลยไปเกิน good กลายเป็น miss และตัดคอมโบ", () => {
        const s = createJudge(taps);
        pressLane(s, 0, 1);
        const events = updateJudge(s, 1.7);
        expect(events.map((e) => e.judgment)).toEqual(["miss"]);
        expect(s.combo).toBe(0);
        expect(s.maxCombo).toBe(1);
    });
});

describe("โน้ตค้าง", () => {
    const hold: JimNote[] = [{ time: 1, lane: 2, end: 2 }];

    it("ค้างจนจบได้สองครั้ง (หัว + หาง)", () => {
        const s = createJudge(hold);
        expect(s.total).toBe(2);
        pressLane(s, 2, 1);
        expect(updateJudge(s, 1.5)).toEqual([]);
        const events = updateJudge(s, 2.01);
        expect(events[0]).toMatchObject({ part: "tail", judgment: "perfect" });
        expect(scoreOf(s)).toBe(1_000_000);
    });

    it("ปล่อยก่อนจบมากเกินไป = หาง miss", () => {
        const s = createJudge(hold);
        pressLane(s, 2, 1);
        expect(releaseLane(s, 2, 1.4)?.judgment).toBe("miss");
    });

    it("ปล่อยก่อนจบนิดเดียวยังได้ perfect", () => {
        const s = createJudge(hold);
        pressLane(s, 2, 1);
        expect(releaseLane(s, 2, 1.9)?.judgment).toBe("perfect");
    });

    it("ไม่กดเลย = miss ทั้งหัวและหาง", () => {
        const s = createJudge(hold);
        updateJudge(s, 3);
        expect(s.counts.miss).toBe(2);
    });
});

describe("resultOf", () => {
    it("เล่นครบ perfect = 1,000,000 เกรด S full combo all perfect", () => {
        const s = createJudge(taps);
        pressLane(s, 0, 1);
        pressLane(s, 1, 1.5);
        pressLane(s, 0, 2);
        const r = resultOf(s);
        expect(r).toMatchObject({ score: 1_000_000, grade: "S", fullCombo: true, allPerfect: true, maxCombo: 3 });
    });

    it("เกรดตามช่วงคะแนน", () => {
        expect(gradeOf(960_000)).toBe("S");
        expect(gradeOf(910_000)).toBe("A");
        expect(gradeOf(850_000)).toBe("B");
        expect(gradeOf(720_000)).toBe("C");
        expect(gradeOf(100)).toBe("D");
    });
});
