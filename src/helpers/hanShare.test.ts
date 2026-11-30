import { describe, expect, it } from "vitest";
import { formatHanSummaryText, formatThaiDate } from "./hanShare";

import { HanSession } from "../types/han";
import { calculateSession } from "./hanCalc";

/** ก๊วนตัวอย่าง: คอร์ทเดียว 200 บาท × 2 ชม. · ลูกหลอดละ 1,080 (12 ลูก) ใช้ 3 ลูก · มา 3 คน */
const session = (patch: Partial<HanSession> = {}): HanSession => ({
    id: "s1",
    date: "2026-11-23T10:00:00.000Z",
    title: "แบดวันเสาร์",
    tiers: [{ id: "t1", label: "ปกติ", pricePerHour: 200, hours: 2 }],
    courts: [{ id: "c1", index: 1, tierIds: ["t1"] }],
    shuttles: [{ id: "b1", name: "RSL", pricePerTube: 1080, piecesPerTube: 12, usedCount: 3 }],
    attendees: ["เอิร์ธ", "บี", "ซี"].map((name) => ({ profileUuid: name, name, shuttleCount: null })),
    ...patch,
});

describe("ข้อความสรุปบิลสำหรับไลน์", () => {
    it("มีหัวบิล ยอดรวม และยอดของทุกคนตามลำดับ", () => {
        const s = session();
        const text = formatHanSummaryText(s, calculateSession(s));
        // คอร์ท 400 + ลูก 270 = 670 → หาร 3 = 223.33 → ปัดขึ้น 224 ต่อคน
        expect(text).toBe(
            [
                "🏸 แบดวันเสาร์ · 23 พ.ย. 69",
                "ค่าคอร์ท ฿400 · ค่าลูก ฿270 · รวม ฿670",
                "",
                "1. เอิร์ธ ฿224",
                "2. บี ฿224",
                "3. ซี ฿224",
                "",
                "รวมเก็บ ฿672 (3 คน · ปัดขึ้นแล้ว)",
                "ส่วนต่าง ฿2 เข้ากองกลาง",
            ].join("\n")
        );
    });

    it("ไม่มีชื่อก๊วน → ใช้ \"ค่าแบด\" · ไม่มีค่าลูก → ไม่โชว์ค่าลูก · หารลงตัว → ไม่มีบรรทัดส่วนต่าง", () => {
        const s = session({ title: "  ", shuttles: [], attendees: session().attendees.slice(0, 2) });
        const text = formatHanSummaryText(s, calculateSession(s));
        expect(text.split("\n")[0]).toBe("🏸 ค่าแบด · 23 พ.ย. 69");
        expect(text).not.toContain("ค่าลูก");
        expect(text).not.toContain("ส่วนต่าง");
    });

    it("ยังไม่เลือกคน → มีแค่หัวบิลกับยอดรวม", () => {
        const s = session({ attendees: [] });
        expect(formatHanSummaryText(s, calculateSession(s)).split("\n")).toHaveLength(2);
    });

    it("วันที่แบบไทย ปี พ.ศ. สองหลัก · วันที่พังคืนค่าเดิม", () => {
        expect(formatThaiDate("2026-01-05T12:00:00")).toBe("5 ม.ค. 69");
        expect(formatThaiDate("ไม่ใช่วันที่")).toBe("ไม่ใช่วันที่");
    });
});
