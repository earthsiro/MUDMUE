import { createSmoothedMapping } from "../../helpers/jimSmoothClock";

/**
 * นาฬิกาที่เกมและหน้าวัด offset ใช้ร่วมกัน
 *
 * `getOutputTimestamp()` บอกว่า "ตอน performance.now() = X ลำโพงกำลังเล่นเสียงที่เวลา Y ของ
 * AudioContext" แต่ค่านี้อัปเดตเป็นก้อน ๆ (ราว 10 ms) และแกว่ง ถ้าใช้ตรง ๆ ทุกเฟรม โน้ตจะ
 * ขยับไม่สม่ำเสมอจนดูกระตุก
 *
 * จึงให้เวลาเดินตาม performance.now() (เรียบทุกเฟรม) + ส่วนต่างกับเวลาเสียงที่ค่อย ๆ ปรับเข้าหา
 * ค่าจริง (ดู helpers/jimSmoothClock) — ภาพลื่น และยังตรงกับเสียงในระดับมิลลิวินาที
 * เวลาของการกดใช้การแปลงเดียวกัน จึงตัดสินตรงกับที่ตาเห็น
 */
export interface AudioClock {
    /**
     * เวลา (ของ AudioContext) ที่กำลังได้ยิน — เรียบ ไม่ถอยหลัง และหยุดนิ่งตอน suspend
     * ส่ง timestamp ของ requestAnimationFrame มาด้วย: เป็นเวลาที่เฟรมนี้จะขึ้นจอจริง ซึ่งสม่ำเสมอ
     * ต่างจาก performance.now() ที่ขึ้นกับว่าโค้ดเริ่มรันช้า/เร็วในเฟรมนั้น (แกว่งได้หลาย ms = ภาพสั่น)
     */
    frame: (perfMs?: number) => number;
    /** เวลาที่ได้ยินอยู่ ณ ตอนที่ event เกิด (ส่ง event.timeStamp) */
    at: (perfMs: number) => number;
    /** ค่าที่วัดได้ดิบ − ค่าที่ใช้จริง (วินาที) ของเฟรมล่าสุด — ใช้ดูว่านาฬิกาเสียงแกว่งแค่ไหน */
    lastError: () => number;
}

export const createAudioClock = (ctx: AudioContext): AudioClock => {
    /** เวลาเสียงจริงที่ "ตอนนี้" ตามที่เบราว์เซอร์รายงาน (หยาบ/แกว่ง) */
    const measure = (now: number): number => {
        const ts = typeof ctx.getOutputTimestamp === "function" ? ctx.getOutputTimestamp() : null;
        if (ts && ts.contextTime && ts.performanceTime) {
            return ts.contextTime + (now - ts.performanceTime) / 1000;
        }
        return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
    };
    const mapping = createSmoothedMapping();
    let last = ctx.currentTime;
    let error = 0;

    return {
        frame: (perfMs) => {
            if (ctx.state !== "running") {
                // ตอนหยุด เวลาเสียงหยุดแต่ performance.now() เดินต่อ → ล้างค่าเพื่อ snap ใหม่ตอนเล่นต่อ
                mapping.reset();
                return last;
            }
            const now = perfMs ?? performance.now();
            const measured = measure(now);
            mapping.update(now, measured);
            error = measured - mapping.at(now);
            last = Math.max(last, mapping.at(now));
            return last;
        },
        at: (perf) => (ctx.state === "running" && mapping.ready() ? mapping.at(perf) : last),
        lastError: () => error,
    };
};
