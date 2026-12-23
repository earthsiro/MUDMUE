/** คำตอบของ 1 คอร์ส */
export interface ChopEntry {
    title: string;
    /** "ทำไมถึงเป็นที่หนึ่ง" — ไม่ใส่ก็ได้ */
    note?: string;
    updatedAt: string;
}

/**
 * ข้อมูลทั้งหมดของ Chop (ใบเดียวของเจ้าของเครื่อง)
 *
 * ทุกอย่างอ้างด้วย id จาก `configs/chopMenus.ts` ไม่ใช่ลำดับ — แก้ config แล้วคำตอบไม่สลับช่อง
 */
export interface ChopData {
    v: 1;
    /** menuId → courseId → คำตอบ (คอร์สที่ไม่อยู่ใน config แล้วก็เก็บไว้ ไม่ทิ้ง) */
    entries: Record<string, Record<string, ChopEntry>>;
    /**
     * คอร์สที่โชว์บนหน้ารวมของแต่ละเมนู
     * - ไม่มี key = อัตโนมัติ (คอร์สแรกที่กรอกแล้ว ตามลำดับใน config)
     * - `null` = ผู้ใช้เลือก "ไม่โชว์"
     * - courseId = ผู้ใช้เลือกเอง (ถ้าคอร์สนั้นว่างหรือถูกลบจาก config → กลับไปใช้แบบอัตโนมัติ)
     */
    featured: Record<string, string | null>;
}
