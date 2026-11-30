import { CHOP_MENUS, type ChopMenuConfig } from "../configs/chopMenus";
import {
    chopSummaryText,
    courseViews,
    emptyChopData,
    filledCount,
    isHidden,
    normalizeChopData,
    resolveFeatured,
    setEntry,
    setFeatured,
} from "./chop";
import { describe, expect, it } from "vitest";

/**
 * Chop อ้างคำตอบด้วย id ของเมนู/คอร์สจาก config — สิ่งที่ต้องไม่พังจึงเป็น
 * (1) แก้ config แล้วคำตอบไม่สลับช่องและไม่หาย และ (2) กติกาเลือกคอร์สขึ้นหน้ารวม
 */

const food: ChopMenuConfig = {
    id: "food",
    name: "อาหาร",
    courses: [
        { id: "main", name: "จานหลัก", placeholder: "" },
        { id: "dessert", name: "ของหวาน", placeholder: "" },
        { id: "drink", name: "เครื่องดื่ม", placeholder: "" },
    ],
};

const NOW = new Date("2026-11-30T12:00:00Z");

describe("config", () => {
    it("id ของเมนูไม่ซ้ำ และ id ของคอร์สไม่ซ้ำภายในเมนู + ใช้ใน URL ได้", () => {
        const menuIds = CHOP_MENUS.map((m) => m.id);
        expect(new Set(menuIds).size).toBe(menuIds.length);
        for (const m of CHOP_MENUS) {
            const ids = m.courses.map((c) => c.id);
            expect(new Set(ids).size, m.id).toBe(ids.length);
            expect(m.courses.length, m.id).toBeGreaterThan(0);
            for (const id of [m.id, ...ids]) expect(id).toMatch(/^[a-z0-9-]+$/);
        }
    });
});

describe("setEntry", () => {
    it("เก็บชื่อกับเหตุผลแบบตัดช่องว่าง และไม่แก้ก้อนเดิม", () => {
        const before = emptyChopData();
        const after = setEntry(before, "food", "main", "  ข้าวขาหมู ", " อร่อย ", NOW);

        expect(after.entries.food.main).toEqual({ title: "ข้าวขาหมู", note: "อร่อย", updatedAt: NOW.toISOString() });
        expect(before.entries).toEqual({});
    });

    it("เหตุผลว่างไม่เก็บ key note", () => {
        const data = setEntry(emptyChopData(), "food", "main", "ข้าวขาหมู", "   ", NOW);
        expect(data.entries.food.main).not.toHaveProperty("note");
    });

    it("ชื่อว่าง = ลบคำตอบของคอร์สนั้น", () => {
        let data = setEntry(emptyChopData(), "food", "main", "ข้าวขาหมู", "อร่อย", NOW);
        data = setEntry(data, "food", "main", "  ", "อร่อย", NOW);
        expect(data.entries.food).toEqual({});
    });

    it("ค่าเหมือนเดิม = คืนก้อนเดิม (เวลาแก้ล่าสุดไม่ขยับ)", () => {
        const data = setEntry(emptyChopData(), "food", "main", "ข้าวขาหมู", "", NOW);
        expect(setEntry(data, "food", "main", "ข้าวขาหมู ", "", new Date())).toBe(data);
    });
});

describe("resolveFeatured", () => {
    const filled = () => {
        let d = emptyChopData();
        d = setEntry(d, "food", "dessert", "บิงซู", "", NOW);
        d = setEntry(d, "food", "drink", "ชาไทย", "", NOW);
        return d;
    };

    it("ยังไม่กรอกเลย = ไม่มีอะไรโชว์", () => {
        expect(resolveFeatured(emptyChopData(), food)).toBeUndefined();
    });

    it("ยังไม่เลือก = คอร์สแรกที่กรอกแล้วตามลำดับ config", () => {
        expect(resolveFeatured(filled(), food)?.course.id).toBe("dessert");
    });

    it("เลือกเองแล้วใช้คอร์สที่เลือก", () => {
        const data = setFeatured(filled(), "food", "drink");
        expect(resolveFeatured(data, food)?.entry?.title).toBe("ชาไทย");
    });

    it("เลือก 'ไม่โชว์' = ไม่มีอะไรโชว์ แม้มีคอร์สที่กรอกแล้ว", () => {
        const data = setFeatured(filled(), "food", null);
        expect(resolveFeatured(data, food)).toBeUndefined();
        expect(isHidden(data, "food")).toBe(true);
    });

    it("คอร์สที่เลือกไว้ถูกลบคำตอบ หรือถูกเอาออกจาก config → กลับไปใช้แบบอัตโนมัติ", () => {
        const picked = setFeatured(filled(), "food", "drink");
        const cleared = setEntry(picked, "food", "drink", "", "", NOW);
        expect(resolveFeatured(cleared, food)?.course.id).toBe("dessert");

        const noDrink = { ...food, courses: food.courses.filter((c) => c.id !== "drink") };
        expect(resolveFeatured(picked, noDrink)?.course.id).toBe("dessert");
    });
});

describe("แก้ config ทีหลัง", () => {
    it("เรียงคอร์สใหม่ คำตอบตามไปกับ id ไม่สลับช่อง และเลขคอร์สตามลำดับใหม่", () => {
        const data = setEntry(emptyChopData(), "food", "drink", "ชาไทย", "", NOW);
        const reordered = { ...food, courses: [...food.courses].reverse() };
        const views = courseViews(data, reordered);

        expect(views[0]).toMatchObject({ no: 1, course: { id: "drink" }, entry: { title: "ชาไทย" } });
        expect(views[2].entry).toBeUndefined();
    });

    it("คอร์สที่ถูกเอาออกไม่ถูกนับ แต่คำตอบยังอยู่ในข้อมูล", () => {
        const data = setEntry(emptyChopData(), "food", "drink", "ชาไทย", "", NOW);
        const noDrink = { ...food, courses: food.courses.filter((c) => c.id !== "drink") };

        expect(filledCount(data, noDrink)).toBe(0);
        expect(data.entries.food.drink.title).toBe("ชาไทย");
        expect(filledCount(data, food)).toBe(1);
    });
});

describe("normalizeChopData", () => {
    it("ของพัง/ไม่ใช่ object = ข้อมูลว่าง", () => {
        for (const raw of [null, "x", 3, [], { entries: "nope" }]) {
            expect(normalizeChopData(raw)).toEqual(emptyChopData());
        }
    });

    it("ทิ้งเฉพาะคำตอบที่พัง เก็บเมนู/คอร์สที่ไม่อยู่ใน config ไว้", () => {
        const data = normalizeChopData({
            entries: {
                food: { main: { title: " ข้าวขาหมู ", note: 5, updatedAt: "t" }, soup: { title: "" }, bad: "x" },
                retired: { old: { title: "ยังอยู่" } },
            },
            featured: { food: "main", music: null, game: 7 },
        });

        expect(data.entries.food).toEqual({ main: { title: "ข้าวขาหมู", updatedAt: "t" } });
        expect(data.entries.retired.old.title).toBe("ยังอยู่");
        expect(data.featured).toEqual({ food: "main", music: null });
    });
});

describe("chopSummaryText", () => {
    it("หนึ่งบรรทัดต่อเมนูที่มีของโชว์ ข้ามเมนูที่ซ่อนหรือว่าง", () => {
        let data = setEntry(emptyChopData(), "food", "dessert", "บิงซู", "", NOW);
        data = setEntry(data, "music", "thai", "เสี้ยววินาที", "", NOW);
        data = setFeatured(data, "music", null);

        expect(chopSummaryText(data, CHOP_MENUS)).toBe("เมนูที่หนึ่งในใจ\nอาหาร · ของหวาน: บิงซู");
    });
});
