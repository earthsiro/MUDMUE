import { DIAL, dialAngle, dialValue, onDialTrack } from "./khuengDial";
import { describe, expect, it } from "vitest";

const range = { min: 18, max: 35, step: 0.5 };
const at = (lbs: number, r = DIAL.radius) => ({ x: r * Math.cos(dialAngle(lbs, range)), y: r * Math.sin(dialAngle(lbs, range)) });

describe("khuengDial", () => {
    it("ชี้ตำแหน่งของค่าไหนก็ได้ค่านั้นกลับมา", () => {
        for (let lbs = 18; lbs <= 35; lbs += 0.5) expect(dialValue(at(lbs), range, lbs)).toBe(lbs);
        expect(dialValue(at(26.2), range, 26)).toBe(26);
    });

    it("ลากเข้าช่องล่างแล้วค้างที่ปลาย ไม่กระโดดข้ามฝั่ง", () => {
        expect(dialValue({ x: -20, y: -150 }, range, 19)).toBe(18);
        expect(dialValue({ x: 20, y: -150 }, range, 34)).toBe(35);
        expect(dialValue({ x: 20, y: -150 }, range, 18)).toBe(18);
        expect(dialValue({ x: -20, y: -150 }, range, 35)).toBe(35);
    });

    it("จับได้เฉพาะบนวงแหวน ไม่ทับหน้าเอ็นหรือก้าน", () => {
        [18, 26.5, 35].forEach((lbs) => expect(onDialTrack(at(lbs), range)).toBe(true));
        expect(onDialTrack({ x: 0, y: 0 }, range)).toBe(false);
        expect(onDialTrack({ x: 0, y: -150 }, range)).toBe(false);
        expect(onDialTrack(at(26, 100), range)).toBe(false);
    });
});
