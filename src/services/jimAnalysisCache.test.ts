import { deleteCachedAnalysis, loadCachedAnalysis, saveCachedAnalysis } from "./jimAnalysisCache";
import { describe, expect, it, vi } from "vitest";

import { JimAnalysis } from "../helpers/jimAnalysis";

/* environment ของเทสไม่มี IndexedDB — ตรงกับกรณี private mode / เบราว์เซอร์ที่ปิดไว้
   ที่เก็บผลวิเคราะห์ต้องพังแบบเงียบ ๆ แล้วให้หน้าเล่นวิเคราะห์ใหม่ตามปกติ */
describe("jimAnalysisCache เมื่อไม่มี IndexedDB", () => {
    const analysis = { duration: 1, beats: [] } as unknown as JimAnalysis;

    it("อ่านไม่ได้ → คืน null (ไปวิเคราะห์ใหม่)", async () => {
        expect(await loadCachedAnalysis("yt:abc", true)).toBeNull();
    });

    it("เขียน/ลบไม่ได้ → ไม่โยน error", async () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        await expect(saveCachedAnalysis("yt:abc", false, analysis)).resolves.toBeUndefined();
        await expect(deleteCachedAnalysis("yt:abc")).resolves.toBeUndefined();
        warn.mockRestore();
    });
});
